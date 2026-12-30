from datetime import datetime

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

import youtube_service
from outlier_analysis import analyze_videos, calculate_medians
from video_mapper import KST, normalize_video

app = FastAPI(
    title="YouTube Outlier API",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        f"http://{host}:{port}"
        for host in ("localhost", "127.0.0.1")
        for port in (5173, 4173)
    ],
    allow_methods=["GET"],
)


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/youtube/channel")
async def get_channel():
    return await youtube_service.get_channel()


@app.get("/youtube/videos")
async def get_videos():
    return await youtube_service.get_videos()


@app.get("/youtube/videos/details")
async def get_video_details():
    return await youtube_service.get_video_details()


@app.get("/youtube/videos/normalized")
async def get_normalized_videos():
    data = await youtube_service.get_video_details()

    items = [
        normalize_video(video)
        for video in data["items"]
    ]

    return {
        "count": len(items),
        "items": items,
    }


@app.get("/youtube/analysis/medians")
async def get_medians():
    data = await get_normalized_videos()

    return calculate_medians(data["items"])


@app.get("/youtube/analysis/outliers")
async def get_outliers(threshold: int = Query(default=3, ge=2)):
    # 채널 정보와 영상 분석에 동일한 업로드 목록을 사용한다.
    channel = await youtube_service.get_channel()
    data = await youtube_service.get_video_details(channel)
    videos = [normalize_video(video) for video in data["items"]]
    stats = channel.get("statistics", {})
    subscribers = stats.get("subscriberCount")
    snippet = channel["snippet"]

    return {
        "fetched_at": datetime.now(KST).isoformat(),
        "channel": {
            "title": snippet["title"],
            "handle": snippet.get("customUrl") or youtube_service.CHANNEL_HANDLE,
            "subscribers": (
                None if stats.get("hiddenSubscriberCount") or subscribers is None
                else int(subscribers)
            ),
        },
        **analyze_videos(videos, threshold),
    }
