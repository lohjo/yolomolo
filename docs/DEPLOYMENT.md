# Deployment

Hosting limits quoted here were read from the official pages on 2026-12-28 and
are cited inline. Recheck them before acting; they change. Every cost figure
is arithmetic on a published list price, not a bill.

## Automatic deployments are off

`vercel.json` sets:

```json
"git": { "deploymentEnabled": false }
```

With this set, Vercel ignores every push: no preview deployment for a branch
or pull request, and no production deployment when a branch merges into
`main`. Nothing in this repository deploys itself.

### Re-enabling automatic deployments

Delete the `git` block from `vercel.json`, or set it per branch:

```json
"git": { "deploymentEnabled": { "main": true } }
```

With the per-branch form, only the branches you name deploy. Commit the change
and push; the next push to a listed branch deploys.

To deploy once without turning the automation back on, run `vercel deploy` for
a preview or `vercel deploy --prod` for production from a linked checkout. The
CLI ignores `git.deploymentEnabled`.

See <https://vercel.com/docs/project-configuration#git.deploymentenabled>.

## What the repository currently describes

| Piece | Where it runs | Defined by |
|---|---|---|
| Next.js app and all API routes | Vercel | `vercel.json`, `package.json` |
| OCR inference | DeepInfra, called per request | `app/api/convert/route.ts` |
| History storage | Supabase, optional | `lib/supabase.ts`, `supabase/migrations/` |
| Sign-in | Google OAuth through NextAuth | `auth.ts` |
| Self-hosted pix2tex stack | Any machine with an NVIDIA GPU | `Dockerfile`, `docker-compose.yml` |

`vercel.json` caps `/api/convert` and `/api/enhance` at 90 seconds and adds
`X-Content-Type-Options` and `X-Frame-Options` to every `/api/*` response.
There is no Google Cloud configuration in the repository: no `cloudbuild.yaml`,
no service YAML, no Terraform. The Dockerfile targets a GPU host, not Cloud
Run.

## Cheaper hosting, ranked

### 1. Vercel Hobby, free, and the app already fits

Hobby gives 4 active CPU-hours, 360 GB-hours of memory, 1,000,000
invocations and 100 GB of transfer a month, with a 300 second function ceiling
on 2 GB and 1 vCPU
(<https://vercel.com/docs/plans/hobby>, <https://vercel.com/docs/limits>,
<https://vercel.com/docs/functions/limitations>).

The app fits with room to spare. Its longest route is capped at 90 seconds,
well under 300. Almost all of that time is spent waiting on DeepInfra rather
than burning CPU, and Vercel bills active CPU, so the 4 CPU-hour allowance
goes a long way. The streaming path uses server-sent events, which Vercel
Functions support; the 4.5 MB request body limit is the real ceiling, and it
caps how large an uploaded image can be.

Steps, from a clean account:

1. `npm i -g vercel`, then `vercel link` in the checkout.
2. `vercel env add` for `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
   `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `ALLOWED_EMAILS`, `DEEPINFRA_API_KEY`,
   and the two Supabase values if you want stored history.
3. Add `https://<your-domain>/api/auth/callback/google` to the authorised
   redirect URIs of the Google OAuth client.
4. `vercel deploy --prod`, or re-enable git deployments as above.

Vercel's terms have historically limited Hobby to non-commercial use. That is
not stated on the pages read for this document, so check the terms before
putting it behind a paid product.

The inference bill is separate and is the only guaranteed cost. DeepInfra
charges per token; `lib/providers.ts` lists the three providers and their
advertised rates.

### 2. Cloudflare Pages and Workers, free, but needs a port

Workers free allows 100,000 requests a day at 10 ms CPU each, with R2 at 10 GB
and free egress and D1 at 5 GB
(<https://developers.cloudflare.com/workers/platform/pricing/>,
<https://developers.cloudflare.com/pages/platform/limits/>). The 10 ms CPU
budget is not the blocker, because the convert route spends its time waiting
on the network rather than computing.

The blocker is the port. Running Next.js App Router on Workers needs
OpenNext or `@cloudflare/next-on-pages`, the routes use `Buffer` and so need
the `nodejs_compat` flag, and NextAuth v5 needs its Edge-compatible
configuration split out of `auth.ts`. That is a real migration, not a
redeploy. Worth it only if Vercel Hobby stops being an option.

### 3. Render free tier, free, but wrong shape for this app

A free web service gives 0.1 CPU and 512 MB, sleeps after 15 minutes idle and
takes about a minute to wake, with 750 hours a month and no persistent disk
(<https://render.com/docs/free>). A minute of cold start in front of a camera
tool is a poor experience, and the free Postgres expires after 30 days, so
history would need Supabase anyway. Listed for completeness, not recommended.

### 4. GitHub Pages or a static Hugging Face Space: does not fit

Both serve static files only
(<https://huggingface.co/docs/hub/spaces-overview>). They could host
`frontend/landing.html` and `frontend/index.html`, but that console posts to a
FastAPI service on `localhost:8000`, and the Next.js app needs a server for
its API routes and the auth callback. Neither can host the product. Gradio and
Docker Spaces need a paid plan, so they are not a free option either.

### 5. Google Cloud Run, if a Google deployment is required

Nothing in this repository deploys to Google Cloud today, and billing is
currently disabled on the maintainer's projects, so this is a plan rather than
a change. Cloud Run's free monthly allowance under request-based billing is
180,000 vCPU-seconds, 360,000 GiB-seconds and 2,000,000 requests
(<https://cloud.google.com/run/pricing>).

If you go there, these settings keep it near zero:

- `--min-instances=0`. Idle minimum instances are billed at $0.0000025 per
  vCPU-second and per GiB-second. One idle instance at 1 vCPU and 512 MiB is
  roughly $10 a month before the free tier, and 2 vCPU with 2 GiB is roughly
  $26. Estimates, from list price arithmetic.
- Request-based billing rather than instance-based, since the app is idle
  between conversions.
- `--max-instances` set to a small number, say 3. Without a cap, a burst bills
  without limit.
- `--cpu=1 --memory=512Mi` for the Next.js server. It does no inference.
- Do not deploy the current `Dockerfile` to Cloud Run. It builds from
  `nvidia/cuda:12.4.1-runtime-ubuntu22.04` for the pix2tex backend, which the
  Next.js app does not use. A Node base image is a fraction of the size.
- Add an Artifact Registry cleanup policy, keeping the last 3 images. The
  always-free Artifact Registry allowance is 0.5 GB, which a handful of CUDA
  images exceeds on its own
  (<https://docs.cloud.google.com/free/docs/free-cloud-features>).
- Secret Manager's free tier covers 6 active secret versions and 10,000
  accesses, which is enough for the seven environment variables only if you
  store them as Cloud Run environment variables rather than one secret each.

## Changes already applied here

- `git.deploymentEnabled: false` in `vercel.json`.
- `.dockerignore`. The build context previously included `node_modules`,
  `.next` and `.git`, all of which were sent to the daemon on every build even
  though the Dockerfile only copies `backend/` and `frontend/`.
- `npm ci` in CI now caches the npm download, which cuts Actions minutes.

Nothing above changes what a user sees.

## Speed work, and how to confirm it

Each item lists the measurement that would settle it. None of these numbers
have been measured, so none are claimed.

| Candidate | Measurement that would confirm it |
|---|---|
| Downscale the uploaded image in the browser before posting | Compare `elapsed_ms` in the `/api/convert` response, and the request size, for the same photo at full resolution and at 1024 px. The backend already downscales to 448 px, so the bytes may be wasted. |
| Use the streaming route from the upload path as well as the camera | Time from submit to first visible character, not to completion. `convertImageStream` exists; `UploadZone` does not call it. |
| Drop `@testing-library/react` and `@testing-library/jest-dom` | `npm ci` wall time before and after. No test imports either package today, but leave them until the in-progress MathJax tests land. |
| Self-host olmOCR instead of calling DeepInfra | Cost per thousand conversions against the GPU hour price. Only wins above a volume this project has not reached. |
| Cache repeat conversions in the Next.js layer | Hit rate on an MD5 of the uploaded bytes. The FastAPI backend already does this with a 64 entry LRU; the Vercel path does not, and serverless instances do not share memory, so measure the hit rate before building it. |
