# Contributing

Thanks for taking a look. Bug reports and small focused pull requests are both
welcome.

## Before you start

Open an issue first for anything that changes the API routes, the auth gate, or
the response shapes. For a typo or a contained fix, go straight to a pull
request.

## Setting up

```bash
npm install
cp .env.example .env.local
npm run dev
```

The landing page and `/api/health` need no configuration. Sign-in needs Google
OAuth credentials and your own address in `ALLOWED_EMAILS`; converting an image
needs `DEEPINFRA_API_KEY`. See [README.md](README.md#configuration).

## Before you push

```bash
npm run check
```

This runs lint, typecheck, tests and the production build, and is the same
command CI runs. A pull request with a failing check will not be merged.

Add a test with any change to real logic: parsers, validation, route
behaviour. Assert what a caller can observe, such as the status code and body a
route returns, rather than how the function reaches it. `__tests__/` mirrors
the source layout.

## Commits and pull requests

- Commit subjects use `type(scope): subject`, for example `fix(history): ...`.
- Keep one concern per commit. A fix and a rename belong in separate commits.
- Say in the pull request body what you ran to check the change.

## Python code

`backend/` and `training/` are not covered by the Node test suite, so changes
there are verified by hand. If you add an import, add it to the matching
`requirements.txt`; a test checks that the two stay in step.

## What not to commit

Never commit `.env.local`, API keys, or personal email addresses. The
allowlist, provider keys and Supabase credentials are all configuration, not
code.
