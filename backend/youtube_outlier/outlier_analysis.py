from statistics import median


# 영상 형식별 조회수 중앙값 계산
def calculate_medians(videos: list[dict]) -> dict:
    result = {}

    for kind in ("롱폼", "쇼츠"):
        views = [
            video["views"]
            for video in videos
            if video["format"] == kind
            and video["views"] is not None
        ]

        result[kind] = {
            "count": len(views),
            "median_views": median(views) if views else None,
        }

    return result


def analyze_videos(videos: list[dict], threshold: int = 3) -> dict:
    """Use the same sample for the baseline regardless of the UI period filter."""
    medians = calculate_medians(videos)
    items = []

    for video in videos:
        kind = video["format"]
        views = video["views"]
        if kind not in medians or views is None:
            continue

        baseline = medians[kind]["median_views"]
        if baseline is None or baseline <= 0:
            continue

        items.append({
            **video,
            "baseline": baseline,
            "multiple": views / baseline,
            "is_outlier": views >= baseline * threshold,
        })

    items.sort(key=lambda item: item["multiple"], reverse=True)
    return {
        "threshold": threshold,
        "medians": medians,
        "analyzed_count": len(items),
        "excluded_count": len(videos) - len(items),
        "outlier_count": sum(item["is_outlier"] for item in items),
        "items": items,
    }
