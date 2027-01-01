"""프로젝트 루트에서 실행. 원본 JPG와 _classes.csv를 그대로 두고 학습 목록만 만든다."""
import argparse
import csv
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

SEED = 42
LEVELS = [f"LEVEL_{n}" for n in range(2, 8)]
LABELS = ["경도", "중등도", "중증"]
PARTS = ["train", "valid", "test"]
NAME = re.compile(r"(\d+)[-_ ]?(Front|Left|Right|Back|Top-Down)_jpg\.rf\.[\w-]+\.jpg", re.I)


def read_groups(root):
    groups = defaultdict(list)
    for part in PARTS:
        folder = root / part
        with (folder / "_classes.csv").open(encoding="utf-8-sig", newline="") as file:
            reader = csv.DictReader(file, skipinitialspace=True)
            if reader.fieldnames != ["filename", *LEVELS]:
                raise ValueError(f"{part} CSV 헤더 확인 필요")
            for row in reader:
                filename = row["filename"]
                match = NAME.fullmatch(filename)
                flags = [row[label] for label in LEVELS]
                if not match or flags.count("1") != 1 or set(flags) - {"0", "1"}:
                    raise ValueError(f"파일명 또는 등급 확인 필요: {filename}")
                number, angle = match.groups()
                level = flags.index("1") + 2
                # 번호는 등급마다 재사용된다. 이 키는 인물 ID의 대용값이다.
                groups[level, int(number)].append((part, filename, angle))
    if not groups:
        raise ValueError("데이터가 비어 있습니다.")
    return groups


def assign_groups(groups):
    rng = random.Random(SEED)
    assignment = {}
    # 원본 train은 회전 증강되었으므로 비증강 사진이 있는 그룹만 평가 후보로 쓴다.
    # 원래 6개 등급의 비율을 유지하며 누적 반올림으로 검증/평가에 약 15%씩 배정한다.
    total = 0
    for level in range(2, 8):
        keys = sorted(k for k in groups if k[0] == level)
        eligible = [k for k in keys if any(p != "train" for p, _, _ in groups[k])]
        quota = round((total + len(keys)) * 0.15) - round(total * 0.15)
        total += len(keys)
        if quota < 1 or len(eligible) < 2 * quota or len(keys) <= 2 * quota:
            raise ValueError(f"LEVEL_{level} 그룹 수가 부족합니다.")
        rng.shuffle(eligible)
        for key in keys:
            assignment[key] = "train"
        for key in eligible[:quota]:
            assignment[key] = "valid"
        for key in eligible[quota:2 * quota]:
            assignment[key] = "test"
    return assignment


def split(root, output):
    groups = read_groups(root)
    assignment = assign_groups(groups)
    rows = {part: [] for part in PARTS}
    seen = {}
    dropped = Counter()
    for key, items in sorted(groups.items()):
        level, number = key
        part = assignment[key]
        label_id = (level - 2) // 2
        for source, filename, angle in sorted(items):
            path = Path(source) / filename
            if not (root / path).is_file():
                raise FileNotFoundError(root / path)
            # 검증/평가 그룹에 딸린 원본 train 사진은 학습에도 쓰지 않는다.
            if part != "train" and source == "train":
                dropped["회전 증강 대상 제외"] += 1
                continue
            image = (root / path).read_bytes()
            if image in seen:
                if seen[image] != key:
                    raise ValueError(f"다른 그룹에도 완전히 같은 파일이 있습니다: {path}")
                dropped["동일 파일 중복 제외"] += 1
                continue
            seen[image] = key
            rows[part].append([path.as_posix(), f"L{level}_{number}", angle,
                               level, label_id, LABELS[label_id]])

    # 저장 전에 그룹 중복, 누락, 클래스 분포를 확인한다.
    used = set()
    for part, items in rows.items():
        keys = {r[1] for r in items}
        counts = Counter(r[5] for r in items)
        if used & keys or set(counts) != set(LABELS):
            raise ValueError(f"{part} 그룹 중복 또는 클래스 누락")
        used.update(keys)
        print(f"{part:5}  {len(keys):3}그룹  {len(items):4}장  " +
              "  ".join(f"{label} {counts[label]}" for label in LABELS))
    if len(used) != len(groups):
        raise ValueError("누락된 그룹이 있습니다.")
    print("그룹 중복 0개 / " + " / ".join(f"{k} {v}장" for k, v in dropped.items()))
    output.mkdir(parents=True, exist_ok=True)
    for part, items in rows.items():
        with (output / f"{part}.csv").open("w", encoding="utf-8-sig", newline="") as file:
            writer = csv.writer(file)
            writer.writerow(["path", "group_id", "angle", "level", "label_id", "label"])
            writer.writerows(items)
    print("저장 위치:", output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=Path("data/hair-loss.v3i.multiclass"))
    parser.add_argument("--output", type=Path, default=Path("data/hair_loss_splits"))
    args = parser.parse_args()
    split(args.data, args.output)
