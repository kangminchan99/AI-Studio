# AI Studio

각 명령 블록은 별도 터미널에서 프로젝트 루트(`README.md`가 있는 폴더)를 기준으로 실행합니다. 2번은 폴더를 이동하지 않고 루트에서 바로 실행합니다.

### 1. 유튜브 분석 API

```sh
cd backend/youtube_outlier
.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. 탈모 사진 분석 API

```sh
cd /Volumes/T7/ai_studio
backend/hair_loss/.venv/bin/python -m uvicorn backend.hair_loss.main:app --host 127.0.0.1 --port 8001 --no-access-log
```

### 3. 프론트엔드

```sh
cd frontend
npm run dev -- --port 5173 --strictPort
```
