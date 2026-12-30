import httpx
from config import YOUTUBE_API_KEY
from fastapi import HTTPException

BASE_URL = "https://youtube.googleapis.com/youtube/v3"
CHANNEL_HANDLE = "@이건민의풍성한이야기"


# YouTube API 공통 요청
async def _request(resource: str, params: dict, error_message: str):
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                f"{BASE_URL}/{resource}",
                params=params,
                headers={"X-Goog-Api-Key": YOUTUBE_API_KEY},
            )
    except httpx.RequestError:
        raise HTTPException(502, "YouTube API 연결 실패") from None

    if response.status_code != 200:
        raise HTTPException(response.status_code, error_message)

    return response.json()


# 채널 정보 조회
async def get_channel():
    data = await _request(
        "channels",
        {
            "part": "snippet,statistics,contentDetails",
            "forHandle": CHANNEL_HANDLE,
        },
        "YouTube API 요청 실패",
    )

    if not data.get("items"):
        raise HTTPException(404, "채널을 찾을 수 없습니다.")

    return data["items"][0]


# 최근 영상 목록 최대 100개 조회
async def get_videos(channel: dict | None = None):
    if channel is None:
        channel = await get_channel()

    playlist_id = channel["contentDetails"]["relatedPlaylists"]["uploads"]

    params = {
        "part": "snippet,contentDetails",
        "playlistId": playlist_id,
        "maxResults": 50,
    }

    items = []

    for _ in range(2):
        page = await _request(
            "playlistItems",
            params,
            "영상 목록 조회 실패",
        )

        items.extend(page.get("items", []))

        token = page.get("nextPageToken")

        if not token:
            break

        params["pageToken"] = token

    return {
        "count": len(items),
        "items": items,
    }


# 영상 상세 정보 최대 100개 조회
async def get_video_details(channel: dict | None = None):
    videos = await get_videos(channel)

    video_ids = [
        item["contentDetails"]["videoId"]
        for item in videos["items"]
        if item.get("contentDetails", {}).get("videoId")
    ]

    items = []

    for start in range(0, len(video_ids), 50):
        batch = video_ids[start:start + 50]

        data = await _request(
            "videos",
            {
                "part": "snippet,statistics,contentDetails,player,liveStreamingDetails",
                "id": ",".join(batch),
                "maxWidth": 1280,
            },
            "영상 상세 정보 조회 실패",
        )

        items.extend(data.get("items", []))

    return {
        "count": len(items),
        "items": items,
    }
