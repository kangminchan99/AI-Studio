"""Run from project root with python -m ai.training.train."""
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path
import random
import re
from time import perf_counter

from PIL import Image
import torch
from torch import nn
from torch.nn import functional as F

from ai.training.head_region import PREPROCESS_ID
from ai.spatial import describe, spatial_scores
from ai.hair_model import (
    CHECKPOINT, LABELS, ROOT, VIEWS, Encoder, decision, normalize,
    predict_scores, prepare, reference_grade, similarity,
)

SEED = 42
DATA = ROOT / 'data'
SPLITS = ('train', 'valid', 'test')


def paired_sources():
    # Keep split ownership from split_dataset.py. Use the full archive to obtain
    # one representative per view, even for groups with no unrotated example.
    owners = {}
    for split in SPLITS:
        with (DATA / 'hair_loss_splits' / f'{split}.csv').open(encoding='utf-8-sig') as f:
            for r in csv.DictReader(f):
                g = r['group_id']
                value = split, int(r['label_id'])
                if owners.setdefault(g, value) != value:
                    raise ValueError(f'Inconsistent group assignment: {g}')
    raw = DATA / 'hair-loss.v3i.multiclass'
    selected = defaultdict(dict)
    for folder in ('valid', 'test', 'train'):
        with (raw / folder / '_classes.csv').open(encoding='utf-8-sig') as f:
            for row in sorted(csv.DictReader(f, skipinitialspace=True), key=lambda r: r['filename']):
                name = row['filename']
                m = re.fullmatch(r'(\d+)[-_ ]?(Front|Top-Down)_jpg\.rf\.[\w-]+\.jpg', name)
                if not m:
                    continue
                level, = [i for i in range(2, 8) if row[f'LEVEL_{i}'] == '1']
                group = f'L{level}_{int(m[1])}'
                if owners[group][1] != (level-2)//2:
                    raise ValueError(f'Invalid label: {group}')
                selected[group].setdefault(m[2], raw / folder / name)
    result = {part: [] for part in SPLITS}
    seen = {}
    for group, (part, label) in sorted(owners.items()):
        paths = [selected[group][v] for v in VIEWS]
        for path in paths:
            with Image.open(path) as im:
                gray = im.convert('L')
                key = min(gray.rotate(k).tobytes() for k in (0, 90, 180, 270))
                if seen.setdefault(key, group) != group:
                    raise ValueError('Duplicate source across groups')
        result[part].append((label, paths))
    return result


@torch.no_grad()
def extract(model, device, items, counts):
    paths = [p for _, pair in items for p in pair]
    tensors, descriptors = [], []
    for i in range(0, len(paths), 4):
        batch = []
        for path in paths[i:i+4]:
            with Image.open(path) as image:
                batch.append(prepare(image, counts))
        descriptors.extend(describe(im) for im in batch)
        tensors.append(model.encode(torch.stack(batch).to(device)).cpu())
    x = torch.cat(tensors).reshape(len(items), 2, -1)
    return x, torch.tensor([label for label, _ in items]), torch.stack(descriptors).reshape(len(items), -1)


def fit_spatial(x, y):
    """Fit a class-balanced L2-regularized logistic model on training pairs only."""
    mean, scale = x.mean(0), x.std(0, unbiased=False).clamp_min(0.001)
    z = ((x - mean) / scale).clamp(-3, 3)
    design = torch.cat((z, torch.ones(len(x), 1)), dim=1)
    target = F.one_hot(y, len(LABELS)).float()
    weights = len(y) / (len(LABELS) * y.bincount()[y, None])
    params = torch.zeros(design.size(1), len(LABELS))
    for _ in range(600):
        residual = (design @ params).softmax(1) - target
        params -= 0.001 * (design.T @ (weights * residual) + params)
    return dict(mean=mean, scale=scale, weight=params[:-1], bias=params[-1])


def fit(x, y, vx, vy):
    # A frozen backbone only needs one pass. Train the three-way linear head on CPU.
    stats = dict(mean=x.mean(0), scale=x.std(0).clamp_min(0.001), reference=F.normalize(x))
    stats['cutoff'] = float(torch.quantile(similarity(vx, stats), 0.05))
    tx, tv = normalize(x, stats), normalize(vx, stats)
    head = nn.Sequential(nn.Dropout(0.45), nn.Linear(x.size(1), len(LABELS)))
    opt = torch.optim.AdamW(head.parameters(), lr=0.001, weight_decay=0.02)
    weights = len(y) / (len(LABELS) * y.bincount())
    history = []
    for epoch in range(1, 21):
        head.train()
        for idx in torch.randperm(len(y)).split(16):
            opt.zero_grad(set_to_none=True)
            loss = F.cross_entropy(head(tx[idx]), y[idx], weight=weights)
            loss.backward()
            opt.step()
        head.eval()
        with torch.no_grad():
            loss = F.cross_entropy(head(tv), vy).item()
            acc = (head(tv).argmax(1) == vy).float().mean().item()
            if not history or loss < min(row['loss'] for row in history):
                stats.update(epoch=epoch, weight=head[1].weight.detach().clone(),
                             bias=head[1].bias.detach().clone())
            history.append(dict(epoch=epoch, loss=loss, accuracy=acc))
    return stats, history


def metrics(y, p):
    matrix = torch.bincount(y*3 + p.argmax(1), minlength=9).reshape(3, 3)
    tp = matrix.diag()
    f1 = (2 * tp / (matrix.sum(1)+matrix.sum(0)).clamp_min(1)).mean()
    return dict(correct=int(tp.sum()), total=len(y), macro_f1=round(float(f1), 4),
                confusion=matrix.tolist())


def evaluate(x, y, heads, spatial):
    scores = torch.stack([predict_scores(x[:, i], h) for i, h in enumerate(heads)], 1)
    margins = torch.stack([similarity(x[:, i], h) - h['cutoff'] for i,h in enumerate(heads)], 1)
    results = {}
    for name, columns in [('Front', [0]), ('Top-Down', [1]), ('paired', [0,1])]:
        p = scores[:, columns]
        pred = p.mean(1)
        accepted = torch.tensor([decision(s, d) == 'ok' for s, d in zip(p, margins[:, columns])])
        results[name] = metrics(y, pred)
        results[name]['accepted'] = metrics(y[accepted], pred[accepted])
    reference = torch.tensor([reference_grade(s, d, aux) is not None
                              for s, d, aux in zip(scores, margins, spatial, strict=True)])
    results['paired']['reference'] = metrics(y[reference], scores.mean(1)[reference])
    return results


def main():
    start = perf_counter()
    random.seed(SEED)
    torch.manual_seed(SEED)
    torch.set_num_threads(3)
    device = 'mps' if torch.backends.mps.is_available() else 'cpu'
    source = paired_sources()
    regions = {split: Counter() for split in SPLITS}
    report = dict(preprocessing=PREPROCESS_ID, regions=regions, labels=LABELS, groups={s: len(data) for s, data in source.items()},
                  seed=SEED, device=device, history={})
    print('Group split:', report['groups'], 'device:', device, flush=True)
    model = Encoder(pretrained=True).to(device)
    x, y, features = extract(model, device, source['train'], regions['train'])
    vx, vy, validation_features = extract(model, device, source['valid'], regions['valid'])
    spatial = fit_spatial(features, y)
    heads = []
    for i, view in enumerate(VIEWS):
        stats, history = fit(x[:,i], y, vx[:,i], vy)
        report['history'][view] = history
        heads.append(stats)
        print(view, 'selected epoch', stats['epoch'], flush=True)
    report['validation'] = evaluate(vx, vy, heads, spatial_scores(validation_features, spatial))
    report['cutoffs'] = {name: h['cutoff'] for name, h in zip(VIEWS, heads)}
    test_x, test_y, test_features = extract(model, device, source['test'], regions['test'])
    report['test'] = evaluate(test_x, test_y, heads, spatial_scores(test_features, spatial))
    CHECKPOINT.parent.mkdir(exist_ok=True, parents=True)
    meta = {k:v for k,v in report.items() if k in ('labels','groups','test','preprocessing')}
    tmp = CHECKPOINT.with_suffix('.tmp')
    torch.save(dict(version=3, spatial=spatial, backbone=model.cpu().state_dict(), heads=heads, meta=meta), tmp)
    tmp.replace(CHECKPOINT)
    report['elapsed_seconds'] = round(perf_counter()-start, 1)
    CHECKPOINT.with_suffix('.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')
    print(regions, report['cutoffs'])
    print(json.dumps(report['test'], ensure_ascii=False), report['elapsed_seconds'], flush=True)


if __name__ == '__main__':
    main()
