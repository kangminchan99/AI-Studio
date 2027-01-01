"""Load a local checkpoint only; network access is not needed for inference."""
from io import BytesIO

import torch
from PIL import Image, ImageStat, UnidentifiedImageError

from ai.training.head_region import PREPROCESS_ID, head_region
from ai.spatial import describe, spatial_scores
from ai.hair_model import (CHECKPOINT, LABELS, Encoder, decision, predict_scores,
                           PREPROCESS, reference_grade, similarity)

MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 25_000_000
ANGLES = ('front', 'top')


class PhotoError(ValueError):
    pass


def read_image(raw, angle):
    name = '정면' if angle == 'front' else '정수리'
    try:
        with Image.open(BytesIO(raw), formats=['JPEG', 'PNG', 'WEBP']) as im:
            if im.width * im.height > MAX_PIXELS or min(im.size) < 100:
                raise PhotoError(f'{name} 사진은 짧은 변 100px 이상, 전체 2,500만 화소 이하로 선택해 주세요.')
            if getattr(im, 'is_animated', False):
                raise PhotoError('움직이는 이미지 대신 한 장의 사진을 선택해 주세요.')
            gray = head_region(im)
            stats = ImageStat.Stat(gray)
            if stats.stddev[0] < 8 or not 12 < stats.mean[0] < 245:
                raise PhotoError(f'{name} 사진의 밝기나 대비를 확인하고 다른 사진을 선택해 주세요.')
            return PREPROCESS(gray.convert('RGB'))
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, SyntaxError, ValueError) as exc:
        if isinstance(exc, PhotoError):
            raise
        raise PhotoError(f'{name} 사진을 읽지 못했어요. JPG, PNG, WebP 파일을 확인해 주세요.') from None


class Predictor:
    def __init__(self, path=CHECKPOINT):
        state = torch.load(path, map_location='cpu', weights_only=True)
        if (state['version'] not in (2, 3) or state['meta'].get('preprocessing') != PREPROCESS_ID
                or tuple(state['meta']['labels']) != LABELS):
            raise RuntimeError('지원하지 않는 모델 파일입니다.')
        self.model = Encoder()
        self.model.load_state_dict(state['backbone'])
        self.heads = dict(zip(ANGLES, state['heads'], strict=True))
        self.meta = state['meta']
        self.spatial = state['spatial'] if state['version'] == 3 else None

    @torch.inference_mode()
    def analyze(self, *, front: bytes, top: bytes):
        duplicate = '같은 사진을 두 번 선택했어요. 정면과 정수리 사진을 따로 선택해 주세요.'
        if front == top:
            raise PhotoError(duplicate)
        inputs = [read_image(front, 'front'), read_image(top, 'top')]
        if torch.equal(*inputs):
            raise PhotoError(duplicate)

        embeddings = self.model.encode(torch.stack(inputs))
        scores, margins = [], []
        for angle, embedding in zip(ANGLES, embeddings, strict=True):
            head = self.heads[angle]
            scores.append(predict_scores(embedding[None], head)[0])
            margins.append(similarity(embedding[None], head).item() - head['cutoff'])
        spatial = None
        if self.spatial is not None:
            features = torch.cat([describe(im) for im in inputs])
            spatial = spatial_scores(features, self.spatial)
        return summarize(torch.stack(scores), margins, spatial)


def summarize(scores, margins, spatial=None):
    """Apply the same two-view decision as ai.training.train.evaluate."""
    status = decision(scores, margins)
    average = scores.mean(0)

    def score_map(row):
        return {label: round(float(value), 5) for label, value in zip(LABELS, row, strict=True)}

    result = {
        'status': status,
        'scores': score_map(average),
        'views': {angle: score_map(row) for angle, row in zip(ANGLES, scores, strict=True)},
        'atypical': [angle for angle, margin in zip(ANGLES, margins, strict=True) if margin < 0],
    }
    if status == 'ok':
        result['label'] = LABELS[int(average.argmax())]
    elif (grade := reference_grade(scores, margins, spatial)) is not None:
        result['reference_label'] = grade
    return result
