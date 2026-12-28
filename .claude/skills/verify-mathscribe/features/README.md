# Features

One file per feature. Each says what it contains, how a user reaches it, how
to drive it, and what bites.

| Feature | File | Verified without credentials |
|---|---|---|
| Landing page | `landing-page.md` | Yes |
| Sign-in and the allowlist | `auth-gate.md` | The gate, yes. A real sign-in, no. |
| Convert and enhance | `convert.md` | The auth and config errors, yes. A conversion, no. |
| History | `history.md` | The auth gate and the unconfigured path, yes. Stored history, no. |
| Self-hosted pix2tex backend | `self-hosted-backend.md` | No. Needs a Python environment with torch. |

"Verified without credentials" means the part a probe can reach with no
`.env.local`. Everything else needs a Google OAuth client, a DeepInfra key, or
a Supabase project. Write down what you could not exercise. Do not infer a
pass from the source.
