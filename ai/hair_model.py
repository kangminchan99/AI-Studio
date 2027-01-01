"""Shared feature extraction for training and local inference."""
from pathlib import Path

import torch
from torch import nn
from torch.nn import functional as F
from torchvision.models import EfficientNet_B0_Weights, efficientnet_b0

from ai.training.head_region import head_region
from ai.training.data_loader import LABELS, image_transform

ROOT = Path(__file__).resolve().parents[1]
CHECKPOINT = ROOT / 'ai/models/hair_loss_model.pth'
VIEWS = ('Front', 'Top-Down')
PREPROCESS = image_transform()
MIN_SCORE = 0.55


def prepare(image, counts=None):
    # The Roboflow v3 export uses grayscale. Match it for phone photos too.
    return PREPROCESS(head_region(image, counts).convert('RGB'))


class Encoder(nn.Module):
    def __init__(self, pretrained=False):
        super().__init__()
        weights = EfficientNet_B0_Weights.DEFAULT if pretrained else None
        self.features = efficientnet_b0(weights=weights).features
        self.requires_grad_(False)
        self.eval()

    def forward(self, x):
        # Pool both texture and final features. Each view still counts once.
        outputs = []
        for i, block in enumerate(self.features):
            x = block(x)
            if i in (3, 5, 8):
                outputs.append(x.mean((2, 3)))
        return torch.cat(outputs, 1)

    def encode(self, images):
        # Invariance to the quarter turns already present in the archive.
        rotations = [images.rot90(i, (2, 3)) for i in range(4)]
        batch = torch.cat(rotations + [r.flip(3) for r in rotations])
        return self(batch).reshape(8, len(images), -1).mean(0)


def normalize(x, stats):
    return ((x - stats['mean']) / stats['scale']).clamp(-4, 4)


def similarity(x, stats):
    return (F.normalize(x) @ stats['reference'].T).topk(3).values.mean(1)


def predict_scores(x, stats):
    return F.linear(normalize(x, stats), stats['weight'], stats['bias']).softmax(1)


def decision(scores, distances):
    """Distances here are signed margins relative to the validation cutoff."""
    if min(distances) < 0:
        return 'out_of_scope'
    if len(scores) == 2 and abs(int(scores[0].argmax()) - int(scores[1].argmax())) == 2:
        return 'conflict'
    if scores.mean(0).max().item() < MIN_SCORE:
        return 'uncertain'
    return 'ok'


def reference_grade(scores, margins, spatial):
    """A supporting grade never changes the base model's abstention status."""
    if spatial is None or decision(scores, margins) not in ('uncertain', 'out_of_scope'):
        return None
    # decision() checks similarity before conflict, so also check for opposing
    # extremes here when one photo is atypical.
    votes = scores.argmax(1)
    if max(margins) < 0 or abs(int(votes[0]) - int(votes[1])) == 2:
        return None
    candidate = int(scores.mean(0).argmax())
    if float(spatial.max()) < MIN_SCORE or int(spatial.argmax()) != candidate:
        return None
    if min(margins) < 0 and any(int(v) != candidate for v, m in zip(votes, margins) if m >= 0):
        return None
    return LABELS[candidate]
