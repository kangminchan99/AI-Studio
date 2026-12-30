from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from pydantic import TypeAdapter


KST = ZoneInfo("Asia/Seoul")
duration_parser = TypeAdapter(timedelta)


# 문자열을 숫자로 변환
def to_count(value):
    return int(value) if value is not None else None


# 영상 데이터 가공
def normalize_video(video: dict) -> dict:
    snippet = video["snippet"]
    stats = video.get("statistics", {})
    details = video.get("contentDetails", {})

    # 게시일 변환
    published = datetime.fromisoformat(snippet["publishedAt"])

    # 영상 길이를 초 단위로 변환
    duration = details.get("duration")
    seconds = None

    if duration:
        seconds = int(
            duration_parser.validate_python(duration).total_seconds()
        )

    # 썸네일 추출
    thumbnails = snippet.get("thumbnails", {})
    image = thumbnails.get("medium") or thumbnails.get("default") or {}

    return {
        "id": video["id"],
        "title": snippet["title"],
        "published_at": published.astimezone(KST).isoformat(),
        "thumbnail_url": image.get("url"),
        "tags": snippet.get("tags", []),
        "duration_seconds": seconds,
        "format": classify_format(video, seconds, published),
        "views": to_count(stats.get("viewCount")),
        "likes": to_count(stats.get("likeCount")),
        "comments": to_count(stats.get("commentCount")),
    }


# 영상 형식 분류
def classify_format(
    video: dict,
    seconds: int | None,
    published: datetime
) -> str:

    # 라이브 방송 확인
    if "liveStreamingDetails" in video:
        return "라이브"

    # 영상 길이 확인
    if seconds is None or seconds <= 0:
        return "확인 필요"

    # 3분 초과 영상
    if seconds > 180:
        return "롱폼"

    # 플레이어 화면 비율 확인
    player = video.get("player", {})

    width = int(player.get("embedWidth") or 0)
    height = int(player.get("embedHeight") or 0)

    if not width or not height:
        return "확인 필요"

    # 가로형 영상
    if width > height:
        return "롱폼"

    # 쇼츠 정책 변경 이전 영상
    if published.date().isoformat() < "2024-10-15":
        return "확인 필요"

    return "쇼츠"