# Landing page

## Sub-features

- Sticky navigation with links to Features, How it works, GitHub, and Launch
  Console.
- Hero with a worked example: the Gaussian integral rendered beside its LaTeX.
- "What it does" cards and a three-step "How it works" row.
- Footer with the version string and the GitHub link.

The whole page is a server component in `app/page.tsx` with inline styles. It
reads no environment variable and makes no request of its own.

## How to get to it (user POV)

Open the site root. No sign-in. "Launch Console" goes to `/console`, which
redirects to sign-in for a signed-out visitor.

## Driving it

```bash
curl -fsS http://127.0.0.1:3123/ | grep -c MathScribe
```

In a browser, open `http://127.0.0.1:3123/` and screenshot the viewport. Check
the hero heading reads "Convert handwriting to LaTeX.", the LaTeX line under
the rendered integral is
`\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}`, and the footer links to
the repository.

`smoke.sh` covers the status code and saves the HTML to `landing.html`.

## Gotchas

- The browser console shows four `ClientFetchError` entries and four 500s from
  `/api/auth/session` whenever `NEXTAUTH_SECRET` is unset. `SessionProvider`
  wraps the whole tree, so this happens on the landing page too. It does not
  affect rendering. Set the secret to silence it.
- `cdn.jsdelivr.net` serves the Tabler icon font and `fonts.googleapis.com`
  serves the typefaces. A sandbox that blocks them still renders the page, with
  fallback fonts and missing icons. Do not read that as a failure.
- The hero says olmOCR returns LaTeX "in under three seconds". Nothing measures
  that. Treat it as marketing copy, not a target.
- The page is prerendered as static. A change to it needs a rebuild before it
  shows up in `npm run build` output.
