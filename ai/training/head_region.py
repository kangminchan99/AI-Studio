"""Estimate a single centred head from its outline. No photos or crops are persisted."""
import numpy as np
from PIL import Image, ImageFilter, ImageOps

PREPROCESS_ID = 'head-outline-v1'
_THETA = np.arange(48, dtype=np.float32) * (2 * np.pi / 48)
_COS, _SIN = np.cos(_THETA), np.sin(_THETA)


def _rank(gray, candidates, step):
    """Score outline support across the whole ellipse, regardless of hair colour."""
    h, w = gray.shape
    x, y, rx, ry = candidates.T
    inside = ((x - rx >= -step) & (x + rx < w + step) &
              (y - ry >= -step) & (y + ry < h + step))
    x, y, rx, ry = candidates[inside].T
    # Use the same relative margin on both sides of a candidate boundary.
    def sample(delta):
        u = np.rint(x[:, None] + (rx[:, None] + delta) * _COS)
        v = np.rint(y[:, None] + (ry[:, None] + delta) * _SIN)
        return gray[v.clip(0, h - 1).astype(int), u.clip(0, w - 1).astype(int)]

    edge = sample(step) - sample(-step)
    # Limit the influence of any one bright object, and penalize partial arcs.
    strength = np.minimum(np.abs(edge) / 45, 1)
    sectors = strength.reshape(-1, 8, 6).mean(2)
    consistency = np.abs(np.clip(edge / 45, -1, 1).mean(1))
    score = 0.65 * sectors.mean(1) + 0.20 * sectors.min(1) + 0.15 * consistency
    offset = ((x - w/2) / w)**2 + ((y - h/2) / h)**2
    score -= 0.8 * offset
    score += 0.08 * ((rx + ry) / min(h, w) - 0.75)
    return candidates[inside], score


def _grid(*axes):
    return np.stack(np.meshgrid(*axes, indexing='ij'), -1).reshape(-1, 4).astype(np.float32)


def head_box(gray):
    """Return a padded PIL box, keeping the entire frame if detection is unreliable."""
    width, height = gray.size
    full = (0, 0, width, height)
    if max(width, height) > 2.5 * min(width, height):
        return full
    scale = 112 / min(width, height)
    w, h = round(width * scale), round(height * scale)
    small = gray.resize((w, h), Image.Resampling.BILINEAR)
    data = np.asarray(small.filter(ImageFilter.GaussianBlur(1.1)), dtype=np.float32)

    # Coarse search followed by local refinement. Vary the aspect ratio so
    # quarter-turns of the training images use the same set of shapes.
    candidates = _grid(w/2 + np.arange(-30, 31, 5), h/2 + np.arange(-30, 31, 5),
                       np.arange(19, 57, 4), [-4, 0, 4])
    r, delta = candidates[:, 2:].T.copy()
    candidates[:, 2] = r + delta
    candidates[:, 3] = r - delta
    shapes, scores = _rank(data, candidates, 4)
    if not len(scores) or scores.max() < 0.48:
        return full
    best = shapes[np.argsort(scores)[-10:]]
    shifts = _grid(*([[-3, -1, 0, 1, 3]] * 4))
    fine = (best[:, None, :] + shifts).reshape(-1, 4)
    fine = fine[(fine[:, 2:].min(1) >= 17) & (fine[:, 2:].max(1) <= 1.36 * fine[:, 2:].min(1))]
    shapes, scores = _rank(data, fine, 2.5)
    if not len(scores) or scores.max() < 0.68:
        return full
    x, y, rx, ry = shapes[scores.argmax()]
    # Keep the scalp, forehead and a small border. Never cut an already tight frame.
    # Small circles often correspond to a part or to glare inside the head.
    if max(rx, ry) < 0.30 * min(w, h) and scores.max() < 0.80:
        return full
    radius = max(rx, ry) * 1.10
    if radius * 2 >= 0.94 * min(w, h) and max(w, h) <= 1.1 * min(w, h):
        return full
    return (max(0, round((x - radius) * width/w)), max(0, round((y - radius) * height/h)),
            min(width, round((x + radius) * width/w)), min(height, round((y + radius) * height/h)))


def head_region(image, counts=None):
    """Shared preprocessing for the CSV loader, training and single-photo API."""
    if image.format == 'JPEG':
        image.draft('L', (600, 600))
    gray = ImageOps.exif_transpose(image).convert('L')
    gray.thumbnail((600, 600))
    box = head_box(gray)
    cropped = box != (0, 0, *gray.size)
    if counts is not None:
        counts['cropped' if cropped else 'full_frame'] += 1
    return gray.crop(box) if cropped else gray
