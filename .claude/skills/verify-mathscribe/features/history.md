# History

## Sub-features

- `GET /api/history` lists the signed-in user's entries, newest first, with
  `limit` capped at 100 and an `offset`.
- `POST /api/history` stores one entry and returns its id and timestamp.
- `DELETE /api/history/<id>` removes an entry, scoped to its owner, and
  answers 404 when the id belongs to someone else.
- The console keeps the newest 50 entries in memory and marks each `synced`
  once the server confirms it.

## How to get to it (user POV)

Sign in, open `/console`, pick the History tab. Each conversion appends a row.
Selecting one restores it and switches back to the camera view. The bin icon
deletes it.

## Driving it

Without Supabase, the read path degrades rather than failing:

```bash
curl -s http://127.0.0.1:3123/api/history -b cookies.txt    # {"entries":[],"total":0}
curl -s -X POST http://127.0.0.1:3123/api/history -b cookies.txt \
  -H 'content-type: application/json' \
  -d '{"latex":"x^2","elapsedMs":12}'                       # 503 Storage not configured
```

With Supabase, apply `supabase/migrations/001_create_history.sql`, set
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, then post an entry, list it,
and delete it by the returned id. Deleting the same id twice should give 204
then 404.

## Gotchas

- Read and write disagree when Supabase is missing: GET answers 200 with an
  empty list, POST answers 503. Assert each separately.
- Rows are filtered by `user_id`, which is the NextAuth subject claim, not the
  email address. Signing in through a different OAuth client gives a different
  subject and so an empty history.
- The table has no row level security in the migration. The service role key
  bypasses it anyway, and the ownership filter lives in the route. Do not move
  that filter.
- `lib/supabase.ts` declares the schema with type aliases, not interfaces. An
  interface has no implicit index signature, the schema constraint silently
  fails, and `insert` degrades to `never[]`, which breaks `npm run build`.
- The client is cached in a module-level variable. Changing the environment
  variables needs a server restart.
- This feature was not exercised against a live Supabase project during the
  open-source readiness pass. Only the unconfigured path and the 401 are
  verified.
