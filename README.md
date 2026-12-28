# MathScribe

Point a camera at a handwritten or printed formula and get LaTeX back.

MathScribe is a Next.js web console for people who write a lot of LaTeX and do
not want to transcribe equations by hand: lecture notes, problem sets, papers.
It sends each frame to the olmOCR-2-7B vision model and renders the returned
LaTeX with MathJax next to the source image.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Live app: <https://yolomolo.vercel.app>

## Contents

- [How it works](#how-it-works)
- [Features](#features)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Running the checks](#running-the-checks)
- [Optional: self-hosted pix2tex backend](#optional-self-hosted-pix2tex-backend)
- [Optional: training](#optional-training)
- [API reference](#api-reference)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Licence](#licence)

## How it works

```
Browser
  |  HTTPS
Vercel, Next.js 14 App Router
  |-- /api/convert       -> DeepInfra olmOCR, server-side DEEPINFRA_API_KEY
  |-- /api/enhance       -> provider from an httpOnly cookie, caller's own key
  |-- /api/set-provider  -> writes that cookie
  |-- /api/history       -> Supabase, when configured
  `-- /api/health        -> fixed readiness payload
```

Every route except `/api/health` requires a signed-in session. `/console` is
behind Google sign-in plus an email allowlist, so there is no open
registration.

The `backend/` directory holds a separate FastAPI service that runs pix2tex
locally. It is not wired into the Next.js app; it serves the standalone console
in `frontend/` and is useful for offline or GPU self-hosting.

## Features

| Feature | Details |
|---|---|
| Live camera capture | Captures a frame every second through `getUserMedia`, rear camera on mobile with a desktop fallback. `Ctrl+Enter` forces a capture. |
| Upload mode | Drag and drop, or click to pick an image. |
| Streaming output | `/api/convert?stream=1` streams partial LaTeX as the model emits it. |
| MathJax preview | The formula renders under the LaTeX as soon as a result arrives. |
| History panel | Past results for the signed-in user, stored in Supabase when it is configured and in memory otherwise. |
| Google sign-in | NextAuth v5 with an email allowlist. |
| Self-hosted backend | Optional FastAPI and pix2tex stack with an LRU cache over the last 64 images. |
| QLoRA training | Scripts to fine-tune olmOCR-2-7B on your own math OCR data. |

Two features exist as API routes but have no interface yet: `/api/enhance` and
`/api/set-provider` let a caller supply their own provider key, and the
`ProviderPicker` component that would drive them is not rendered anywhere. See
[API reference](#api-reference) for calling them directly.

## Quick start

Node 20 or newer.

```bash
npm install
cp .env.example .env.local   # then fill it in, see Configuration
npm run dev
```

Open <http://localhost:3000>. The landing page and `/api/health` work with no
configuration at all. Signing in needs Google OAuth credentials, and converting
an image needs `DEEPINFRA_API_KEY`.

## Configuration

Copy `.env.example` to `.env.local`.

| Variable | Required | Purpose |
|---|---|---|
| `GOOGLE_CLIENT_ID` | yes | Google OAuth client for sign-in. |
| `GOOGLE_CLIENT_SECRET` | yes | Matching client secret. |
| `NEXTAUTH_SECRET` | yes | Session signing key. `openssl rand -base64 32`. |
| `NEXTAUTH_URL` | yes | Base URL of the deployment, for OAuth callbacks. |
| `ALLOWED_EMAILS` | yes | Comma-separated sign-in allowlist. **Nobody can sign in while this is empty.** |
| `DEEPINFRA_API_KEY` | yes | Server-side key for `/api/convert`. Without it the route answers `503 {code:"NO_KEY"}`. |
| `SUPABASE_URL` | no | Enables stored history. |
| `SUPABASE_SERVICE_ROLE_KEY` | no | Enables stored history. |

Create OAuth credentials at
[console.cloud.google.com](https://console.cloud.google.com) under APIs and
Services, Credentials, and add `<your-domain>/api/auth/callback/google` to the
authorised redirect URIs.

For stored history, apply `supabase/migrations/001_create_history.sql` to your
Supabase project. Without both Supabase variables the history panel still
works, but entries live only for the session.

## Running the checks

```bash
npm run check
```

That runs ESLint, `tsc --noEmit`, the Vitest suite and the production build, in
that order, and is exactly what CI runs. Run the individual steps with
`npm run lint`, `npm run typecheck`, `npm run test` and `npm run build`.

## Optional: self-hosted pix2tex backend

Python 3.11 or newer. This stack is standalone: it serves `frontend/` and its
own API, and the Next.js app does not call it.

```bash
pip install -r backend/requirements.txt
cd backend && python -m uvicorn main:app --reload --port 8000
```

The first run downloads roughly 100 MB of pix2tex weights from Hugging Face.
Serve the static console over HTTP, not `file://`, because `getUserMedia`
needs a secure context:

```bash
cd frontend && python -m http.server 3000
```

Docker builds both halves together and needs the NVIDIA container runtime:

```bash
docker compose up --build                   # pix2tex only
docker compose --profile vlm up --build     # adds a local olmOCR vLLM server
```

`albumentations==1.4.3` must stay pinned; pix2tex 0.1.4 breaks on
albumentations 2.x.

For GPU inference, install a CUDA build of torch over the default one:

```bash
pip install torch --extra-index-url https://download.pytorch.org/whl/cu121
CUDA_VISIBLE_DEVICES=0 python -m uvicorn main:app --port 8000
```

## Optional: training

QLoRA fine-tuning of olmOCR-2-7B. Needs a 24 GB GPU.

```bash
pip install -r training/requirements.txt
python -m training.train --epochs 5 --lr 1e-4 --max-samples 1000
```

## API reference

| Endpoint | Method | Body | Response |
|---|---|---|---|
| `/api/convert` | POST | `multipart/form-data` with `image` | `{latex, confidence, elapsed_ms, model}`. Add `?stream=1` for server-sent partial results. |
| `/api/enhance` | POST | `multipart/form-data` with `image` | Same shape, using the provider in the cookie. |
| `/api/set-provider` | POST | `{providerId, apiKey}` | `{ok:true}`, and sets the `mathscribe-provider` httpOnly cookie. |
| `/api/history` | GET, POST | query `limit`, `offset`; or `{latex, elapsedMs, rawResponse?, sourceTab?}` | List of entries, or the created entry. |
| `/api/history/<id>` | DELETE | none | `204`, or `404` if the entry belongs to someone else. |
| `/api/health` | GET | none | `{status:"ok", model_loaded:true, loading:false, error:null}`. |

`confidence` is a fixed value, not a model score. olmOCR has no confidence API,
so the routes report `0.9` and the pix2tex backend reports `0.85`.

Valid `providerId` values are `deepinfra`, `parasail` and `cirrascale`, listed
with their endpoints in `lib/providers.ts`. The key is stored in an httpOnly
cookie and never written to the repository.

## Deployment

The app runs on Vercel. Automatic deployment from git is currently switched
off in `vercel.json`; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for how to
turn it back on, and for cheaper hosting options.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). To report a vulnerability, follow
[SECURITY.md](SECURITY.md).

## Licence

MIT, see [LICENSE](LICENSE).

MathScribe calls [olmOCR](https://github.com/allenai/olmocr) by Ai2. The prompt
in `lib/olmocr-prompt.ts` and the front-matter contract it asks for come from
that project.
