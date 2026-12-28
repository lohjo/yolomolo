---
name: verify-mathscribe
description: Launch MathScribe, check its configuration, drive its features against the running app, and capture evidence. Use when verifying a change to the Next.js app, the auth gate, the API routes, or the FastAPI backend.
---

# Verify MathScribe

Verify against the running app, not against the source. Every claim below was
produced by running the commands in it.

## Launch

```bash
npm ci
node node_modules/next/dist/bin/next dev -p 3123
```

Start `next` directly rather than through `npm run dev`. `npm` wraps it in a
second process, and on Windows killing the wrapper leaves the server running.

The app starts with no configuration. The landing page, both auth pages and
`/api/health` all work with an empty environment. Sign-in and OCR do not; see
Doctor.

For the pix2tex backend, see `features/self-hosted-backend.md`.

## Doctor

| Symptom | Cause | Fix |
|---|---|---|
| `/api/auth/session` answers 500 and the console logs `ClientFetchError` | `NEXTAUTH_SECRET` is unset | Put it in `.env.local`. `openssl rand -base64 32`. |
| Sign-in bounces to `/auth/denied` for an address you expect to work | `ALLOWED_EMAILS` is empty or lacks that address | Add it to `.env.local`. Empty denies everyone by design. |
| `/api/convert` answers `503 {"code":"NO_KEY"}` | `DEEPINFRA_API_KEY` is unset | Add it, or accept that OCR stays unverified. |
| `/api/enhance` answers `503 {"code":"NO_PROVIDER"}` | No `mathscribe-provider` cookie | Call `/api/set-provider` first, while signed in. |
| History is empty after a reload | Supabase is unconfigured | Set both `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` and apply the migration. |
| The port is busy | A previous run is still up | See Cleanup. |

A 500 from `/api/auth/session` with no `.env.local` is expected and does not
block the probes below.

## Drive

Run every signed-out probe at once:

```bash
bash .claude/skills/verify-mathscribe/smoke.sh evidence 3123
```

It launches the server, waits for `/api/health`, probes nine routes, writes the
evidence, stops the server, and exits non-zero on the first mismatch. Expected
output, confirmed on 2026-12-28:

```
PASS  landing page renders               GET /                      200
PASS  health needs no session            GET /api/health            200
PASS  sign-in page renders               GET /auth/signin           200
PASS  denied page renders                GET /auth/denied           200
PASS  console redirects when signed out  GET /console               307
PASS  convert rejects anonymous          POST /api/convert          401
PASS  enhance rejects anonymous          POST /api/enhance          401
PASS  set-provider rejects anonymous     POST /api/set-provider     401
PASS  history rejects anonymous          GET /api/history           401
```

Per feature, read the matching file in `features/`. Start with
`features/README.md`.

To look at a page, open `http://127.0.0.1:3123/` in a browser and screenshot
it. The landing page needs no session.

## Evidence

`smoke.sh` writes into the directory given as its first argument:

| File | What it shows |
|---|---|
| `probes.txt` | One line per route, with the status and the expected status. |
| `health.json` | The body `/api/health` returned. |
| `landing.html` | The served landing page. |
| `dev-server.log` | Server output, including compile errors. |

Add a screenshot by hand when a change is visual. Say which parts of a feature
you could not exercise, and why, rather than inferring a pass.

## Cleanup

`smoke.sh` stops its own server through an exit trap. After a manual launch:

```bash
# Linux and macOS
pkill -f 'next dev -p 3123'

# Windows
netstat -ano | grep ':3123' | awk '{print $5}' | sort -u | xargs -r -n1 taskkill //F //PID
```

Delete the evidence directory when the change has landed. Never commit
`.env.local`.

## Helpers

- `smoke.sh` in this directory. Launch, probe, evidence and cleanup in one
  command, safe to rerun.
- `npm run check` runs lint, typecheck, tests and the production build. Run it
  before the smoke script; a compile error shows up there with a better
  message.
- `features/` holds one file per feature, with how a user reaches it and how to
  drive it.
