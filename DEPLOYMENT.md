# Deployment and Operations — Shobai

**Status:** Deployment configuration and local production verification are
prepared. No public deployment has been completed from this repository, and no
hosting-provider credentials are stored here. Treat the live URL, platform
settings, TLS, shared rate-limit store, and provider accounts as unverified until
they are checked in the target environment.

## Runtime

- Node.js 20.9 or newer; verified locally on Node.js 24.13.0.
- Next.js 16 App Router with a Node.js runtime for `POST /api/extract`,
  `GET /api/ai`, `POST /api/speech`, and `GET /api/health`.
- No database, object store, or document persistence is required.
- `GET /api/health` is intentionally available without optional basic auth so a
  platform health check can use it.
- Route handlers declare `maxDuration = 60`. The application-level extraction
  timeout is 25 seconds and the speech timeout is 20 seconds.

```bash
npm ci
npm run build
npm run start
```

The default local URL is <http://localhost:3000>.

## Environment

No provider key is required for extraction or source-preserving views. All
provider variables are server-only; never prefix them with `NEXT_PUBLIC_`.

| Variable | Required | Purpose |
|---|---|---|
| `UPSTASH_REDIS_REST_URL` | No | Shared HTTPS rate-limit and feedback-aggregate store URL. Must be paired with the token. |
| `UPSTASH_REDIS_REST_TOKEN` | No | Shared rate-limit and feedback-aggregate store bearer token. |
| `FEEDBACK_WEBHOOK_URL` | No | Optional HTTPS webhook for the full clarity-feedback payload; when absent, only aggregate counts may be stored. |
| `ALLOWED_ORIGINS` | No | Comma-separated browser origins allowed to call the POST APIs in addition to the request origin. Set when a proxy hides the public origin. |
| `SHOBAI_BASIC_AUTH_USER` | No | Optional whole-app basic-auth username. Pair with the password. |
| `SHOBAI_BASIC_AUTH_PASSWORD` | No | Optional whole-app basic-auth password. Use a long unique value over HTTPS. |
| `ENABLE_HSTS` | No | Set to `on` only after HTTPS is enforced for the domain. |
| `AI_API_URL` | No | OpenAI-compatible chat-completions URL. |
| `AI_API_KEY` | No | Server-only AI provider key. |
| `AI_MODEL` | No | AI model identifier. |
| `AI_JSON_MODE` | No | Set to `off` if the provider rejects JSON response mode. |
| `TTS_PROVIDER` | No | Only `azure` is currently supported. |
| `TTS_API_KEY` | No | Server-only Azure Speech key. |
| `TTS_REGION` | No | Azure Speech region. |
| `TTS_VOICE_BN` | No | Bangla voice; defaults to `bn-BD-NabanitaNeural`. |
| `TTS_VOICE_EN` | No | English voice; defaults to `en-US-JennyNeural`. |
| `TTS_ENDPOINT` | No | Optional HTTPS endpoint override; non-HTTPS values are rejected. |

If only one basic-auth value is set, the proxy fails closed with HTTP 503 rather
than silently exposing the app. If both are unset, access control is disabled for
the public demo. Basic auth is a coarse gate, not an account system: it has no
per-user accounts, MFA, session revocation, or application-level login throttling.
Use a long random password and platform/WAF rate limiting if the deployment is
private.

## Platform configuration

### Vercel or another managed Next.js host

1. Import the repository and set the production branch.
2. Add the server-only environment variables in the platform dashboard, not in a
   committed file. Use separate preview and production values.
3. Confirm the extract/speech routes use the Node.js runtime and have enough
   execution time. The repository requests up to 60 seconds; the plan must allow
   the observed request time.
4. Attach a shared Upstash Redis store for multi-instance rate limiting, or state
   clearly that the limiter is per process. The code falls back to the per-process
   bucket if the shared store is unavailable.
5. Set `ALLOWED_ORIGINS` to the canonical HTTPS origin if the platform rewrites
   the internal request URL or if a custom domain fronts the deployment.
6. Do not enable AI or speech until provider terms, retention, budget, and human
   quality review are accepted.
7. Run the clean-session checks in the checklist below against the deployed URL.

### Render (Blueprint or Web Service)

The repository includes `render.yaml`, so **New → Blueprint** can create the
service with the checked-in settings. To configure it manually instead, create one
**Web Service**:

- **Runtime:** Node
- **Build command:** `npm ci --include=dev && npm run build`
- **Start command:** `npm run start`
- **Health check path:** `/api/health`
- **Region:** Singapore for South Asian latency
- **Plan:** `free` for a no-billing demo; `1c-2g` (1 CPU / 2 GB) for reliable OCR
- **Node version:** `22.22.0` (also declared in `package.json` under `engines`)

Node 22 ships npm 10, which validates the lockfile more strictly than npm 11.
Regenerate `package-lock.json` with npm 10 (`npx npm@10 install --package-lock-only`)
before committing; npm 11 prunes optional peer entries (`@emnapi/*`) that npm 10
then reports as missing, failing `npm ci` on Render. `package.json` pins
`packageManager` to `npm@10.9.4` for Corepack users.

The Blueprint declares the optional AI variables with `sync: false` for the
secret (`AI_API_KEY`) and commits the Groq endpoint/model
(`https://api.groq.com/openai/v1/chat/completions`, `openai/gpt-oss-120b`,
`AI_JSON_MODE=json`). Enter the key in the Render dashboard, never in the
repository. `GET /api/ai` reports `ai.configured: true` once the URL, key, and
model are present. Groq retired `llama-3.3-70b-versatile` for free/developer
accounts on 16 August 2026; use `openai/gpt-oss-120b` or `openai/gpt-oss-20b`.
Groq's production chat models are text-only, so leave `AI_VISION_MODEL` unset
and image description stays "not configured". The same console key in
`GROQ_API_KEY` enables server-side Whisper transcription.

One service serves both the frontend and the `/api/*` routes. Do not split them
across two hosts: the browser calls same-origin paths, and splitting would require
rewriting those calls plus CORS/cookie work. The public `onrender.com` URL is the
live demo link; add a custom domain in the Render dashboard if needed.

The Blueprint sets `ENABLE_HSTS=on` because Render terminates TLS. Add optional
provider keys and Upstash values in the dashboard, never in the repository. Free
instances spin down after inactivity, so the first request can take 30–60 seconds;
warm the URL before a demo.

#### Keeping a free instance awake

Free instances spin down after about 15 minutes without inbound traffic. To keep
one warm, point an uptime monitor such as cron-job.org at the cheap liveness
endpoint (not the home page, and not `/api/health`, which loads the PDF and OCR
modules):

- **URL:** `https://<your-service>.onrender.com/api/ping`
- **Schedule:** every 10 minutes (14 leaves almost no margin before spin-down)
- **Method / expected status:** `GET`, `200`
- **Timeout:** 30 seconds or more, since a cold start can take 30–60 seconds
- Turn on failure notifications, and check the job's history shows `200`.

Render's **Logs** tab shows only what the app prints, and `next start` prints no
access log. The app therefore writes one `[ping]` line (at most once a minute) for
`/api/ping` and `/api/health`. The service's **Metrics** tab also charts inbound
HTTP requests whether or not they are logged. A free service kept awake around the
clock uses about 744 of the 750 free instance-hours per month, so it leaves room
for only one such service per account. For a service that must never cold-start,
use a paid plan. The free 512 MB instance may run out of memory on large
OCR jobs, so use `1c-2g` when testing scanned PDFs.

### Self-hosted Node behind a reverse proxy

- Terminate TLS at the proxy and forward `Host`, `X-Forwarded-Proto`, and the
  observed client address. Strip client-supplied `X-Forwarded-For` / `X-Real-IP`
  values at the edge. The limiter prefers `X-Real-IP` and otherwise uses the
  right-most `X-Forwarded-For` value.
- Set the proxy request-body ceiling above the application limits (the largest
  accepted multipart body is approximately 11 MB including form overhead). Do not
  rely on the proxy alone; the app also enforces its own caps.
- Set `ALLOWED_ORIGINS` to the public origin if it differs from the internal
  request URL.
- Keep `/api/health` reachable for the platform probe; do not expose Redis or
  provider credentials to the public network.
- Use a process manager that restarts the Node server. In-memory rate-limit state
  is lost on restart by design.
- If `SHOBAI_BASIC_AUTH_*` is enabled, protect the whole app except the health
  probe. Confirm static assets still load after authentication.

## Security controls in this build

- Server-only AI and TTS adapters; keys are read from `process.env` and are never
  returned in API responses or browser bundles.
- An origin check on `POST /api/extract`, `POST /api/speech`, and
  `POST /api/feedback`. Same-origin requests and non-browser requests without
  `Origin` are accepted; a supplied cross-site origin is rejected with
  `403 FORBIDDEN_ORIGIN`. The admin rate-limit reset endpoint also checks origin.
  `ALLOWED_ORIGINS` provides an explicit allowlist for proxy deployments.
- Optional HTTP Basic authentication through `proxy.ts`. It covers pages and API
  routes, bypasses only `GET /api/health`, compares credentials without early exit,
  and uses `no-store` on challenge responses.
- CSP, frame denial, MIME sniffing protection, referrer policy, a restrictive
  permissions policy, cross-origin opener/resource policies, and DNS prefetch
  control are set in `next.config.ts`. HSTS is opt-in. `proxy.ts` generates a
  per-request script nonce and adds it to the CSP and request headers; root pages
  render dynamically so Next.js can attach the nonce to its script tags.
- Strict request-body caps, file/page/pixel limits, a 25-second extraction
  deadline, a bounded extraction queue (2 active, 8 waiting), safe error mapping,
  and no document storage.
- Rate limiting is keyed on a SHA-256-derived client key, with optional shared
  Upstash storage and per-process fallback. The limit is 30 requests per 10
  minutes per key, with separate extraction, speech, and feedback buckets. Shared
  keys are fixed to the current window so a blocked request cannot extend the
  lockout. Only the right-most proxy-appended forwarding address is used; a
  deployment must strip client-supplied forwarding headers at the edge.
- Optional clarity feedback reports whether storage used a full webhook, aggregate
  counts only, or nothing. It never accepts document text.
- The privacy notice is served at `/privacy`.

The CSP uses a per-request nonce with `'strict-dynamic'` for scripts. `style-src`
still permits `'unsafe-inline'` for Next.js and browser speech UI compatibility.
Review the policy after any new client-side script, font, worker, or media source
is added. Because nonces are request-specific, do not reintroduce static
prerendering for pages that carry the CSP unless the policy is changed.

## Retention and privacy

- Uploaded files, extracted text, generated adaptations, and returned audio are
  processed in memory for the request and are not persisted by the app.
- Browser preferences and communication cards use `localStorage` and remain on
  the device until site data is cleared.
- Rate-limit keys are hashed. In-memory buckets disappear with the process;
  shared-store keys expire after the 10-minute window.
- Optional clarity feedback is stored only if a webhook or Redis store is
  configured. A webhook receives the full payload including the free-text note; a
  Redis store receives only aggregate rating and category counts. When neither is
  configured, the request is accepted but nothing is stored. Review webhook and
  Redis retention before enabling either.
- Hosting access logs, proxy logs, and provider-side retention are controlled by
  those operators. Review them before handling sensitive content.
- Optional AI adaptation sends extracted text to the configured provider only
  after explicit user opt-in. Optional server speech sends the selected text chunk
  to Azure Speech only after explicit user action. Neither feature is a place for
  confidential records without permission and a provider review.
- No document-level deletion endpoint exists because no document is stored. Clear
  browser site data to remove preferences and communication cards.

See [SECURITY_PRIVACY_ETHICS.md](SECURITY_PRIVACY_ETHICS.md) and the live
`/privacy` page for the user-facing notice and unresolved reviews.

## Health check

```bash
curl -fsS https://your-deployment.example/api/health
```

Expected response: HTTP 200 with `ok: true`, `service: "shobai"`,
`status: "healthy"`, `checks.pdf`/`checks.ocr`/`checks.canvas` set to `"ok"`,
and a request ID. A missing runtime module returns HTTP 503 with
`status: "degraded"`. The endpoint does not report provider keys, configuration
values, or document data.

## Verification commands

Run these against a production build before claiming a deployment works:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run start
npm run test:api
npm run test:ui
npm run eval:live
```

`test:api` and `test:ui` default to `http://localhost:3000`. Use `BASE_URL` for a
different local port. Do not run them against a deployment whose basic auth is
enabled unless the test client is configured to authenticate; they intentionally
test the public-demo configuration.

### Optional basic-auth smoke check

With a local production server started with both basic-auth variables:

```bash
curl -i http://localhost:3001/api/health   # 200 without credentials
curl -i http://localhost:3001/reader       # 401 without credentials
curl -i -u demo:your-password http://localhost:3001/reader   # 200 with credentials
```

If only one variable is set, `/reader` must return 503 and never render the app.

### Origin check

```bash
curl -i -X POST http://localhost:3000/api/extract \
  -H "content-type: application/json" \
  -H "origin: https://evil.example" \
  --data '{"kind":"text","text":"blocked","language":"en"}'
```

Expected: HTTP 403 with `FORBIDDEN_ORIGIN`, no extracted document.

## Release checklist

- [ ] Secrets are configured only in the hosting environment; inspect the
      repository and built client assets for accidental `NEXT_PUBLIC_*` secrets.
- [ ] TLS is enforced; `ENABLE_HSTS=on` only after that is true.
- [ ] `ALLOWED_ORIGINS` matches the public origin and the trusted-proxy behavior
      is verified.
- [ ] Optional basic auth is tested both enabled and misconfigured.
- [ ] Health check is reachable and returns no sensitive data.
- [ ] Shared rate-limit store is live-tested, or the per-process limitation is
      explicitly accepted and documented.
- [ ] `/privacy` is visible and the provider disclosure matches what is enabled.
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass.
- [ ] `npm run test:api` and `npm run test:ui` pass against the production build.
- [ ] A clean browser session completes desktop and mobile extraction, view
      switching, preferences, communication cards, and privacy navigation.
- [ ] A backup demo recording exists and labels any simulated/mocked content.
- [ ] Provider terms, budget, and human review are accepted before enabling AI or
      server speech.
- [ ] Manual screen-reader, physical-device, zoom, forced-colors, and formal
      accessibility review are recorded before claiming conformance.

## Rollback and demo fallback

Keep the previous successful deployment alias and the last known-good build
available. If a deployment regresses, restore the previous alias, then verify
`/api/health`, a text extraction, and the privacy page. For a demo, use the local
production build only after the same checks; if a provider is unavailable, leave
AI off and use the transcript/browser-speech path. Do not present a prerecorded
provider response as a live call.

## Known deployment gaps

- No public URL has been verified from this checkout.
- No live Upstash/Redis store has been exercised.
- No malware-scanning or abuse-review service is integrated. The app validates
  file signatures and bounds, never executes uploaded files, and does not persist
  them, but that is not a malware scan.
- No live AI or Azure Speech account has been called, and no Bangla listening
  review has been completed.
- Basic auth has no application-level login throttling or account lifecycle. It is
  suitable only as a coarse private-demo gate behind a platform/WAF control.
- No formal penetration test, privacy audit, WCAG conformance audit, or
  screen-reader/device review has been completed.
