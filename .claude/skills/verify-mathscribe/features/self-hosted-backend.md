# Self-hosted pix2tex backend

## Sub-features

- `POST /convert` runs pix2tex locally, with a 90 second ceiling.
- `POST /enhance` forwards to a local vLLM server running olmOCR, 60 seconds.
- `GET /health` reports whether the model finished loading.
- `GET /vlm/status` reports whether the vLLM server answered.
- An LRU cache over the MD5 of the raw image bytes, 64 entries.
- `frontend/` is a static console that talks to this service directly.

This stack is independent of the Next.js app. No route in `app/` calls it.

## How to get to it (user POV)

Someone self-hosting runs both halves and opens the static console on
`http://localhost:3000`, which posts to `http://localhost:8000`.

## Driving it

```bash
pip install -r backend/requirements.txt
cd backend && python -m uvicorn main:app --port 8000 &
cd frontend && python -m http.server 3000 &

curl -s http://localhost:8000/health | jq .          # model_loaded false, then true
curl -s http://localhost:8000/vlm/status | jq .
curl -s -X POST http://localhost:8000/convert -F "image=@formula.png" | jq .
```

`/health` reports `model_loaded: false` for the first minute or so while the
weights load on a background thread. Poll it before posting an image, or
`/convert` answers 503.

A second call with the same bytes should come back with `"cached": true` and a
much smaller `elapsed_ms`. That is the cheapest proof the cache works.

Check the dependency manifest without installing anything:

```bash
npx vitest run __tests__/backend/requirements.test.ts
```

## Gotchas

- This feature was not exercised during the open-source readiness pass.
  Installing it pulls torch and pix2tex, which no environment here had. Every
  command above is written from the source and is unverified.
- The first run downloads about 100 MB of weights from Hugging Face.
- Serve `frontend/` over HTTP. From `file://`, `getUserMedia` refuses and the
  camera tab silently does nothing.
- `albumentations` must stay at 1.4.3. pix2tex 0.1.4 breaks on 2.x at runtime,
  not at install time, so a bad resolve looks fine until the first inference.
- Inference is serialised behind a lock because pix2tex is not thread safe.
  Concurrent requests queue; that is not a hang.
- A blank frame logs `RuntimeWarning: invalid value encountered in divide` and
  returns empty LaTeX. Expected.
- The CORS regex accepts any `*.vercel.app` origin, so any site on that domain
  can call a backend you expose publicly. Keep it on localhost.
- The Dockerfile builds from `nvidia/cuda:12.4.1-runtime-ubuntu22.04` and
  `docker compose` reserves a GPU. There is no CPU-only compose path.
