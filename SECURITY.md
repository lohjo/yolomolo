# Security policy

## Reporting a vulnerability

Report vulnerabilities through GitHub private security advisories: open the
[Security tab](https://github.com/lohjo/yolomolo/security/advisories/new) of
this repository and choose "Report a vulnerability". The report stays private
until a fix is published.

Please do not open a public issue for a vulnerability.

Include the affected route or file, the steps to reproduce, and what an
attacker gains. Expect a first reply within a week.

## Scope

This is a hobby project with no paid support and no service level agreement.
The Next.js app under `app/`, the auth gate in `auth.ts` and `middleware.ts`,
and the FastAPI service in `backend/` are all in scope.

## Known limits

These are design choices, not bugs:

- Provider API keys sent to `/api/set-provider` are stored in an httpOnly
  cookie on the caller's browser. A browser compromise exposes that key.
- The FastAPI service in `backend/` has no authentication and accepts requests
  from any `*.vercel.app` origin. Do not expose it to the internet.
- Access control is a single email allowlist. There are no roles.
