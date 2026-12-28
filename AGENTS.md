# AGENTS.md

Run `npm run check` before you hand work back. It runs lint, typecheck, tests
and the production build. Commands, env vars and routes are in
[README.md](README.md); this file is only what a check cannot catch.

## What is enforced, and by what

| Rule | Enforced by |
|---|---|
| Lint and React hook rules | `npm run lint` |
| Types compile, including the Supabase schema | `npm run typecheck` |
| Route and parser behaviour | `npm run test` |
| The production build still compiles | `npm run build`, inside `npm run check` |
| Every Python import is declared in a requirements file | `__tests__/backend/requirements.test.ts` |
| An unset `ALLOWED_EMAILS` denies every sign-in, with no default | `__tests__/lib/allowlist.test.ts` |
| No push deploys to Vercel | `git.deploymentEnabled` in `vercel.json` |
| Secrets and scratch stay untracked | `.gitignore` |

## What a check will not catch

- `backend/` is standalone. The Next.js app never calls it; it serves the
  console in `frontend/` on its own. Do not add a proxy route expecting it.
- pix2tex is not thread safe. `MathOCR.infer` holds a lock on purpose, and
  `asyncio.to_thread` keeps the event loop free. Do not parallelise it.
- `albumentations==1.4.3` and `pix2tex==0.1.4` are pinned because pix2tex 0.1.4
  breaks on albumentations 2.x. Unpinning either breaks inference at runtime,
  not at install.
- `KMP_DUPLICATE_LIB_OK=TRUE` is set at the top of `main.py` and `ocr.py` to
  stop an OpenMP duplicate-library abort on Windows. It must stay before the
  torch import.
- `confidence` is a fixed number, `0.9` for olmOCR and `0.85` for pix2tex.
  Neither model exposes a score. Do not present it as one.
- A blank or solid-colour frame makes pix2tex log `RuntimeWarning: invalid
  value encountered in divide` and return empty LaTeX. That path is handled;
  it is not a bug to fix.
- Serve `frontend/` over HTTP, never `file://`. `getUserMedia` needs a secure
  context.
- `ALLOWED_EMAILS` starts empty, so a fresh deployment denies every sign-in
  until it is set. That is deliberate. `auth.ts` gets the list from
  `allowlistFromEnv`, which is the one place the variable is read and the only
  place a test can stop a default address creeping back in.
- `/api/enhance` and `/api/set-provider` have no interface. `ProviderPicker`
  exists but nothing renders it. Wiring it up is a feature, not a fix.
- The FastAPI CORS regex accepts any `*.vercel.app` origin. Do not expose that
  service publicly.

## House style

- One concern per commit, subject as `type(scope): subject`.
- Tests assert what a caller observes, such as a status code and body.
- Do not add a comment that restates the line below it.
