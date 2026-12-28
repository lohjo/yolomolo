# Convert and enhance

## Sub-features

- `/api/convert` posts the image to DeepInfra's olmOCR with the server's own
  key, `max_tokens` 1024, an 85 second abort.
- `?stream=1` on the same route relays server-sent partial LaTeX as the model
  emits it.
- `/api/enhance` posts to whichever provider sits in the `mathscribe-provider`
  cookie, `max_tokens` 8000, a 90 second abort.
- `/api/set-provider` validates `providerId` against `lib/providers.ts` and
  writes the httpOnly cookie.
- In the console, `CameraCapture` grabs a frame every second and `UploadZone`
  takes a dropped file. Both run through `lib/use-ocr-pipeline.ts` and render
  with MathJax.

## How to get to it (user POV)

Sign in, open `/console`, then either leave the Camera tab pointed at a
formula or drop an image on the Upload tab. `Ctrl+Enter` forces a capture. The
LaTeX appears on the right with the rendered formula beneath it.

Nothing in the interface reaches `/api/enhance` or `/api/set-provider`.
`ProviderPicker` implements the form but no page renders it, so those two
routes are API-only today.

## Driving it

Without a key, confirm the two configuration errors:

```bash
# signed in, DEEPINFRA_API_KEY unset
curl -s -X POST http://127.0.0.1:3123/api/convert -b cookies.txt   # 503 NO_KEY
# signed in, no provider cookie
curl -s -X POST http://127.0.0.1:3123/api/enhance -b cookies.txt   # 503 NO_PROVIDER
```

With a key, drive a real conversion:

```bash
curl -s -X POST http://127.0.0.1:3123/api/convert \
  -b cookies.txt -F "image=@formula.png" | jq .
```

Expect `{latex, confidence, elapsed_ms, model}`. The model returns markdown
with a front-matter block; `lib/parse-olmocr.ts` splits it, and
`npx vitest run __tests__/lib/parse-olmocr.test.ts` covers that split without
any network call.

For the camera path, a browser is required: `getUserMedia` needs a real or
virtual camera device and a secure context.

## Gotchas

- `confidence` is always `0.9`. It is a constant in the route, not a model
  score. Never report it as accuracy.
- A conversion costs money on the configured provider. Do not loop it.
- The camera captures once a second. `CAPTURE_INTERVAL` in
  `components/CameraCapture.tsx` is 1000, not the 2000 that older notes claim.
  An in-flight request suppresses the next capture.
- `/api/convert` returns 502 for any upstream error and 504 only for its own
  timeout, so an upstream 401 from a bad key surfaces as 502.
- `vercel.json` caps both routes at 90 seconds. The abort signals sit just
  under that; raising one without the other produces a platform timeout with
  no JSON body.
- This feature was not exercised during the open-source readiness pass. No
  DeepInfra key was available, so only the 401 and the parser are verified.
