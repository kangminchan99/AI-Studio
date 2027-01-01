"""Auxiliary two-view model for reference grades on otherwise deferred pairs."""
import numpy as np
import torch

from ai.training.data_loader import IMAGE_SIZE


def describe(image):
    """Measure exposure proxies, not anatomical scalp area or a clinical stage."""
    # Undo the first channel of the shared ImageNet normalization. All three
    # channels originate from the same grayscale crop.
    gray = image[0].cpu().numpy() * 0.229 + 0.485
    tile = IMAGE_SIZE // 15
    patches = gray.reshape(15, tile, 15, tile)
    light = patches.mean((1, 3))
    texture = (np.abs(np.diff(patches, axis=1)).mean((1, 3)) +
               np.abs(np.diff(patches, axis=3)).mean((1, 3))) / 2
    # Smooth bright areas are more likely to be exposed, but can also be glare.
    exposure = light / (1 + (texture / 0.04)**2)
    y, x = np.mgrid[-7:8, -7:8]
    radius2 = x*x + y*y
    features = []
    for field in (light, -texture, exposure):
        # Require continuity across the central strip at its weakest row.
        # Source photos include quarter turns, so consider both axes.
        core = field[2:13, 2:13]
        continuity = max(a[:, 3:8].mean(1).min() for a in (core, core.T))
        features.extend((field[radius2 <= 36].mean(), field[radius2 <= 12].mean(), continuity))
    return torch.tensor(features, dtype=torch.float32)


def spatial_scores(x, stats):
    z = ((x - stats['mean']) / stats['scale']).clamp(-3, 3)
    return (z @ stats['weight'] + stats['bias']).softmax(-1)
