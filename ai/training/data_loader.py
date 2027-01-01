"""프로젝트 루트에서 python -m ai.training.data_loader 로 확인한다."""

import csv
from pathlib import Path

import torch
from PIL import Image
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms

if __package__:
    from ai.training.head_region import head_region
else:
    from head_region import head_region

# label_id가 각각 0, 1, 2인 과제용 분류 이름
LABELS = ("경도", "중등도", "중증")
BATCH_SIZE = 16
IMAGE_SIZE = 150


def image_transform():
    """ImageNet 가중치를 사용할 EfficientNet-B0의 입력을 준비한다."""
    return transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.ToTensor(),  # 픽셀 범위 0~255 → 0~1, 채널을 첫 축으로 이동
        transforms.Normalize(
            mean=(0.485, 0.456, 0.406),
            std=(0.229, 0.224, 0.225),
        ),
    ])


class HairLossDataset(Dataset):
    """CSV 한 줄을 이미지 한 장과 정답 번호 한 개로 바꾼다."""

    def __init__(self, split, data_dir=Path("data")):
        if split not in ("train", "valid", "test"):
            raise ValueError(f"지원하지 않는 분할: {split}")
        data_dir = Path(data_dir)
        self.root = data_dir / "hair-loss.v3i.multiclass"
        csv_path = data_dir / "hair_loss_splits" / f"{split}.csv"
        with csv_path.open(encoding="utf-8-sig", newline="") as file:
            self.rows = list(csv.DictReader(file))
        if not self.rows:
            raise ValueError(f"비어 있는 CSV: {csv_path}")
        self.transform = image_transform()

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, index):
        row = self.rows[index]
        label = int(row["label_id"])
        if not 0 <= label < len(LABELS) or row["label"] != LABELS[label]:
            raise ValueError(f"잘못된 등급: {row['path']}")

        # CSV 이름이 분할을 결정한다. path 열은 원본 사진의 위치다.
        # 흑백 사진을 RGB로 읽으면 같은 픽셀값이 세 채널에 복제된다.
        with Image.open(self.root / row["path"]) as photo:
            image = self.transform(head_region(photo).convert("RGB"))
        return image, label


def make_loader(split, batch_size=BATCH_SIZE, data_dir=Path("data"), seed=42):
    """학습용만 순서를 섞고 마지막 묶음에 남은 사진도 모두 사용한다."""
    return DataLoader(
        HairLossDataset(split, data_dir),
        batch_size=batch_size,
        shuffle=(split == "train"),
        drop_last=False,
        num_workers=0,
        generator=torch.Generator().manual_seed(seed),
    )


def check_loaders():
    """모델을 학습하지 않고 모든 파일을 한 번씩 읽어 입력 형식을 점검한다."""
    seen = set()
    for split in ("train", "valid", "test"):
        loader = make_loader(split)
        groups = {row["group_id"] for row in loader.dataset.rows}
        if seen.intersection(groups):
            raise ValueError(f"{split}에 다른 분할과 겹치는 그룹이 있습니다.")
        seen.update(groups)

        counts = torch.zeros(len(LABELS), dtype=torch.long)
        for step, (images, labels) in enumerate(loader):
            if step == 0 and split == "train":
                print("첫 배치 이미지:", list(images.shape))
                print("첫 배치 정답:", list(labels.shape))
            if images.shape != (len(labels), 3, IMAGE_SIZE, IMAGE_SIZE):
                raise ValueError(f"{split} 이미지 크기 오류")
            if not torch.isfinite(images).all():
                raise ValueError(f"{split} 픽셀값 오류")
            counts += torch.bincount(labels, minlength=len(LABELS))

        stats = " / ".join(f"{name} {n}장" for name, n in zip(LABELS, counts.tolist()))
        print(f"{split}: {len(loader.dataset)}장, {len(loader)}배치 ({stats})")
    print("데이터 로딩 완료")


if __name__ == "__main__":
    check_loaders()
