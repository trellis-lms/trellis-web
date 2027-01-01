# Deploy to Cloudflare Workers

The app runs on Workers through [OpenNext](https://opennext.js.org/cloudflare). Configuration:
`wrangler.jsonc`, `open-next.config.ts` and `public/_headers`. GitHub Actions does not deploy.

## Cloudflare build settings

Production builds (the production branch):

| Setting        | Value               |
| -------------- | ------------------- |
| Build command  | `npm run cf:build`  |
| Deploy command | `npm run cf:deploy` |

Preview builds (every other branch and pull request, "Previews" tab of the build settings):

| Setting         | Value                  |
| --------------- | ---------------------- |
| Build command   | `npm run cf:build`     |
| Preview command | `npx wrangler preview` |

The deploy and preview steps both need the `.open-next/` output of `cf:build`; a plain
`npm run build` leaves nothing for them to upload. `wrangler preview` also needs the `previews`
block in `wrangler.jsonc`.

## Variables

| Variable                           | When    | Meaning                                                                                            |
| ---------------------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `TRELLIS_BACKEND_URL`              | runtime | Backend origin. Without it `/api/...` answers 503.                                                 |
| `TRELLIS_SESSION_SECRET`           | runtime | Secret (base64, 32 bytes) sealing the session cookie. Without it `/api/...` answers 503.           |
| `TRELLIS_SESSION_SECRET_PREVIOUS`  | runtime | Optional. The key before a rotation, accepted for decryption only.                                 |
| `TRELLIS_ACCESS_TOKEN_TTL_SECONDS` | runtime | Optional. Backend access-token lifetime in seconds (default 900).                                  |
| `TRELLIS_PUBLIC_ORIGIN`            | both    | Public origin of the app: the write-origin check, link pictures, canonical links and the sitemap.  |
| `TRELLIS_CLIENT_IP_HEADER`         | runtime | Header that carries the real client address: `cf-connecting-ip` on Workers.                        |
| `TRELLIS_LIVE_ORIGINS`             | build   | `wss://` origin of the live connection; see [release visibility](guide/release-features.md).       |
| `TRELLIS_MEDIA_ORIGINS`            | build   | Origin of the picture storage.                                                                     |
| `TRELLIS_RELEASE_BUILD`            | build   | `true` for the production build: it fails without the three origins and the two operator settings. |
| `NEXT_PUBLIC_OPERATOR_NAME`        | build   | Who runs this deployment, printed on `/privacy` and `/terms`.                                      |
| `NEXT_PUBLIC_CONTACT_EMAIL`        | build   | Email address for questions and data requests, printed on the same pages.                          |
| `TRELLIS_CONTACT_EMAIL`            | runtime | Optional. Contact address on `/about`; unset, `NEXT_PUBLIC_CONTACT_EMAIL` is shown.                |
| `TRELLIS_CONTACT_URL`              | runtime | Optional. Contact web address (`http(s)://`) on `/about`.                                          |
| `NEXT_PUBLIC_MOCK_DOMAINS`         | build   | `true` serves the in-browser mock backend, for demos only.                                         |

`TRELLIS_SESSION_SECRET` is a Workers secret (`openssl rand -base64 32`, then
`wrangler secret put TRELLIS_SESSION_SECRET`), never a `vars` entry. To rotate it, put the new key in
`TRELLIS_SESSION_SECRET`, move the old one to `TRELLIS_SESSION_SECRET_PREVIOUS`, and remove that after
the 30-day refresh window.

Set `TRELLIS_CLIENT_IP_HEADER=cf-connecting-ip` on Workers: Cloudflare sets that header and a client
cannot spoof it. The proxy drops every client-supplied address header (`X-Forwarded-For`,
`X-Real-IP`, `Forwarded`, `CF-Connecting-IP`, `True-Client-IP`) and sends the backend one
`X-Forwarded-For` with that address, only when it parses as an IP. The backend must list the
Worker's egress ranges in `TRELLIS_RATE_LIMIT_TRUSTED_PROXIES` (see `docs/guide/rate-limiting.md`
in trellis-backend), or it ignores the header and rate-limits the Worker as one client.

To review signed-in screens without signing in, also set the build variable
`NEXT_PUBLIC_MOCK_AUTO_SIGN_IN=true` next to `NEXT_PUBLIC_MOCK_DOMAINS=true`. Every visitor is then
the sample admin. Remove it after the review.

## Run the Worker locally

```bash
npm run cf:build
```

```bash
npm run cf:preview
```

## Limits to know

- `src/proxy.ts` (locale redirect) is a Node.js proxy, which the adapter supports only
  experimentally. After an adapter or Next.js upgrade, check that `/` still redirects to a locale.
- Install scripts of `workerd` and `esbuild` stay denied in `package.json`: both ship their binary as
  an optional platform package.
- Files under `/_next/static` are served without the Worker, so `next.config.ts` headers do not reach
  them. What they need is repeated in `public/_headers`, including the policy of the speech worker's
  script.
- No incremental cache is configured: public pages are rendered again on each request.
