"""Local smoke tests. Run from the repository root using the hair_loss venv."""
import base64
from io import BytesIO
import unittest

from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
import torch

from ai.hair_model import prepare
from ai.spatial import describe
from ai.inference.predict import read_image, summarize
from ai.training.head_region import PREPROCESS_ID, head_box

from ai.training.train import paired_sources
from backend.hair_loss.main import app


def encoded(blob):
    return base64.b64encode(blob).decode('ascii')


class HeadRegionTests(unittest.TestCase):
    def test_detect_and_transform(self):
        for fill, bg in [(30, 200), (200, 30)]:
            with self.subTest(fill=fill):
                image = Image.new('L', (320, 480), bg)
                ImageDraw.Draw(image).ellipse((64, 150, 264, 350), fill=fill)
                left, top, right, bottom = head_box(image)
                self.assertTrue(0 < left <= 64 and 0 < top <= 150)
                self.assertTrue(264 <= right < 320 and 350 <= bottom < 480)
                data = BytesIO()
                image.save(data, format='JPEG')
                with Image.open(BytesIO(data.getvalue())) as source:
                    sample = prepare(source)
                self.assertTrue(torch.equal(sample, read_image(data.getvalue(), 'top')))

    def test_spatial_invariance(self):
        sample = torch.rand((3, 150, 150), generator=torch.Generator().manual_seed(42))
        original = describe(sample)
        torch.testing.assert_close(original, describe(sample.rot90(1, (1, 2))))
        torch.testing.assert_close(original, describe(sample.flip(2)))

    def test_fallback(self):
        self.assertEqual(head_box(Image.new('L', (200, 320), 150)), (0, 0, 200, 320))
        close = Image.new('L', (150, 150), 240)
        ImageDraw.Draw(close).ellipse((2, 2, 148, 148), fill=40)
        self.assertEqual(head_box(close), (0, 0, 150, 150))


class PairTests(unittest.TestCase):
    def test_average(self):
        scores = torch.tensor([[0.15, 0.80, 0.05], [0.55, 0.35, 0.10]])
        result = summarize(scores, [0.1, 0.1])
        self.assertEqual(result['label'], '중등도')
        self.assertEqual(result['scores'], {'경도': 0.35, '중등도': 0.575, '중증': 0.075})
        self.assertEqual(result['views']['top']['경도'], 0.55)

    def test_reference_only_when_supported(self):
        scores = torch.tensor([[0.7, 0.2, 0.1], [0.4, 0.5, 0.1]])
        support = torch.tensor([0.8, 0.1, 0.1])
        result = summarize(scores, [0.1, -0.1], support)
        self.assertEqual(result['status'], 'out_of_scope')
        self.assertNotIn('label', result)
        self.assertEqual(result['reference_label'], '경도')
        self.assertNotIn('reference_label', summarize(scores, [0.1, -0.1]))
        for margins, aux in [
            ([-0.1, -0.1], support),
            ([-0.1, 0.1], support),
            ([0.1, -0.1], torch.tensor([0.4, 0.3, 0.3])),
            ([0.1, -0.1], torch.tensor([0.1, 0.8, 0.1])),
        ]:
            self.assertNotIn('reference_label', summarize(scores, margins, aux))

    def test_reference_for_uncertain_pair(self):
        scores = torch.tensor([[0.2, 0.5, 0.3], [0.3, 0.5, 0.2]])
        result = summarize(scores, [0.1, 0.1], torch.tensor([0.1, 0.8, 0.1]))
        self.assertEqual(result['status'], 'uncertain')
        self.assertEqual(result['reference_label'], '중등도')

    def test_no_override_or_conflicting_reference(self):
        support = torch.tensor([0.8, 0.1, 0.1])
        strong = torch.tensor([[0.1, 0.1, 0.8], [0.1, 0.2, 0.7]])
        result = summarize(strong, [0.1, 0.1], support)
        self.assertEqual(result['label'], '중증')
        self.assertNotIn('reference_label', result)
        opposed = torch.tensor([[0.9, 0.05, 0.05], [0.2, 0.1, 0.7]])
        for margins in ([0.1, -0.1], [0.1, 0.1]):
            self.assertNotIn('reference_label', summarize(opposed, margins, support))

    def test_cautions(self):
        for status, second, margin in [
            ('conflict', [0.01, 0.09, 0.90], 0.1),
            ('uncertain', [0.1, 0.8, 0.1], 0.1),
            ('out_of_scope', [0.8, 0.1, 0.1], -0.1),
        ]:
            with self.subTest(status=status):
                result = summarize(torch.tensor([[0.9, 0.05, 0.05], second]), [0.1, margin])
                self.assertEqual(result['status'], status)
                self.assertNotIn('label', result)
                self.assertEqual(result['atypical'], ['top'] if margin < 0 else [])


class ApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.client.__enter__()
        cls.addClassCleanup(cls.client.__exit__, None, None, None)
        front, top = paired_sources()['test'][0][1]
        cls.front, cls.top = encoded(front.read_bytes()), encoded(top.read_bytes())

    def send(self, **data):
        return self.client.post('/hair-loss/analyze', json=data)

    def test_requires_both(self):
        for data in [{}, {'front': self.front}, {'top': self.top},
                     {'front': self.front, 'back': self.top},
                     {'front': self.front, 'top': self.top, 'extra': 'aA=='},
                     {'front': 'invalid', 'top': self.top}, {'front': [], 'top': self.top}]:
            self.assertEqual(self.send(**data).status_code, 400)
        response = self.client.post('/hair-loss/analyze', headers={'Content-Type': 'application/json'},
                                    content='{"top":"aA==","top":"aA=="}')
        self.assertEqual(response.status_code, 400)

    def test_errors(self):
        self.assertEqual(self.send(front=self.front, top=self.front).status_code, 422)
        self.assertEqual(self.send(front=encoded(b'broken'), top=self.top).status_code, 422)
        blank = BytesIO()
        Image.new('L', (150, 150), 128).save(blank, 'PNG')
        self.assertEqual(self.send(front=self.front, top=encoded(blank.getvalue())).status_code, 422)

    def test_size_limit(self):
        big = encoded(b'x' * (10 * 1024 * 1024 + 1))
        self.assertEqual(self.send(front=self.front, top=big).status_code, 413)

    def test_local(self):
        state = self.client.get('/health').json()
        self.assertTrue(state['ready'])
        self.assertEqual(state['preprocessing'], PREPROCESS_ID)
        headers = {'Origin': 'http://localhost:5173', 'Access-Control-Request-Method': 'POST'}
        response = self.client.options('/hair-loss/analyze', headers=headers)
        self.assertEqual(response.headers['access-control-allow-origin'], headers['Origin'])
        headers['Origin'] = 'https://example.org'
        response = self.client.options('/hair-loss/analyze', headers=headers)
        self.assertNotIn('access-control-allow-origin', response.headers)

    def test_prediction(self):
        result = self.send(top=self.top, front=self.front)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.headers['cache-control'], 'no-store')
        data = result.json()
        self.assertIn(data['status'], ('ok', 'uncertain', 'out_of_scope', 'conflict'))
        self.assertEqual('label' in data, data['status'] == 'ok')
        self.assertAlmostEqual(sum(data['scores'].values()), 1, places=4)
        for label, score in data['scores'].items():
            expected = sum(data['views'][view][label] for view in ('front', 'top')) / 2
            self.assertAlmostEqual(score, expected, places=4)
