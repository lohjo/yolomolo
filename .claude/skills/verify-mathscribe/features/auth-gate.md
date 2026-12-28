# Sign-in and the allowlist

## Sub-features

- Google sign-in through NextAuth v5 (`auth.ts`).
- An email allowlist from `ALLOWED_EMAILS`, parsed in `lib/allowlist.ts`.
  Unknown addresses land on `/auth/denied`.
- `middleware.ts` guards `/console/:path*`; `app/console/layout.tsx` redirects
  again on the server.
- Every API route except `/api/health` calls `auth()` first and answers 401.

## How to get to it (user POV)

Click "Launch Console". A signed-out visitor is sent to `/auth/signin`, signs
in with Google, and lands on `/console`. An address outside the allowlist is
sent to `/auth/denied` instead.

## Driving it

The gate, with no credentials:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3123/console          # 307
curl -s -o /dev/null -w '%{http_code}\n' -X POST http://127.0.0.1:3123/api/convert  # 401
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3123/api/history      # 401
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3123/auth/denied      # 200
```

The allowlist rules, without a browser:

```bash
npx vitest run __tests__/lib/allowlist.test.ts
```

A real sign-in needs a Google OAuth client whose authorised redirect URI
includes `http://localhost:3123/api/auth/callback/google`, plus
`NEXTAUTH_SECRET` and your address in `ALLOWED_EMAILS`. Then open `/console`
in a browser and complete the Google flow.

## Gotchas

- A bodyless POST is enough to test the 401. The session check runs before the
  route reads the request. Do not use `curl -F 'image=@/dev/null'`; it fails
  under Git Bash and reports status `000`, which looks like the app refusing
  the request when it is curl refusing to send one.
- `ALLOWED_EMAILS` empty means nobody can sign in. That is deliberate and a
  test pins it. Do not "fix" it with a default address.
- `/console` answers 307, not 302. Assert the number you expect.
- `trustHost: true` is set in `auth.ts`, so the callback URL comes from the
  request. Behind a proxy that rewrites Host, sign-in redirects somewhere
  unexpected.
- Sign-in state lives in a cookie. Reuse one curl cookie jar across calls, or
  every request looks signed out.
