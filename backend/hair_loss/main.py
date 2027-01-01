"""Local-only API. Run from the project root on port 8001."""
import asyncio
import base64
import binascii
from contextlib import asynccontextmanager
import json

import torch
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool
from starlette.middleware.trustedhost import TrustedHostMiddleware

from ai.hair_model import CHECKPOINT
from ai.inference.predict import ANGLES, MAX_BYTES, PhotoError, Predictor

MAX_REQUEST = len(ANGLES) * ((MAX_BYTES + 2) // 3 * 4) + 1024
ORIGINS = [f'http://{host}:{port}' for host in ('localhost', '127.0.0.1') for port in (5173, 4173)]


@asynccontextmanager
async def lifespan(app):
    torch.set_num_threads(3)
    app.state.model = Predictor() if CHECKPOINT.is_file() else None
    app.state.lock = asyncio.Lock()
    yield
    app.state.model = None


app = FastAPI(title="Hair Vision", lifespan=lifespan)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=['localhost', '127.0.0.1', 'testserver'])
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=['GET', 'POST'],
                   allow_headers=['Content-Type'])


@app.middleware('http')
async def no_cache(request, call_next):
    response = await call_next(request)
    response.headers['Cache-Control'] = 'no-store'
    return response


@app.get('/health')
def health():
    model = app.state.model
    return {'ready': model is not None, 'required_views': ANGLES,
            'spatial': model is not None and model.spatial is not None,
            'preprocessing': model.meta['preprocessing'] if model is not None else None}


async def read_photos(request):
    # Do not use UploadFile: its temporary files can spill to disk.
    if request.headers.get('content-type', '').split(';')[0].strip().lower() != 'application/json':
        raise HTTPException(415, '사진은 JSON 형식으로 전송해 주세요.')
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > MAX_REQUEST:
            raise HTTPException(413, '사진은 한 장당 10MB까지 분석할 수 있어요.')
        body.extend(chunk)
    try:
        # Keep each key so duplicate entries for the same angle are also rejected.
        pairs = json.loads(body, object_pairs_hook=tuple)
        if not isinstance(pairs, tuple) or len(pairs) != len(ANGLES):
            raise ValueError
        photos = {}
        for angle, value in pairs:
            if angle not in ANGLES or angle in photos or not isinstance(value, str) or not value:
                raise ValueError
            raw = base64.b64decode(value, validate=True)
            if len(raw) > MAX_BYTES:
                raise HTTPException(413, '사진은 한 장당 10MB까지 분석할 수 있어요.')
            photos[angle] = raw
        return photos
    except (ValueError, binascii.Error, RecursionError):
        raise HTTPException(400, '정면과 정수리 사진을 각각 한 장씩 선택해 주세요.') from None


@app.post('/hair-loss/analyze')
async def analyze(request: Request):
    """Supply a JSON object with base64 image data under both front and top."""
    if app.state.model is None:
        raise HTTPException(503, '학습된 모델 파일이 없어요. 모델을 준비한 후 분석 서버를 다시 실행해 주세요.')
    if app.state.lock.locked():
        raise HTTPException(429, '다른 사진을 분석하고 있어요. 잠시 후 다시 시도해 주세요.')
    async with app.state.lock:
        photos = await read_photos(request)
        try:
            return await run_in_threadpool(app.state.model.analyze, **photos)
        except PhotoError as error:
            raise HTTPException(422, str(error)) from None
