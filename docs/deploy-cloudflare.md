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

| Variable                           | When    | Meaning                                                                                              |
| ---------------------------------- | ------- | ---------------------------------------------------------------------------------------------------- |
| `TRELLIS_BACKEND_URL`              | runtime | Backend origin. Without it `/api/...` answers 503.                                                   |
| `TRELLIS_SESSION_SECRET`           | runtime | Secret (base64, 32 bytes) sealing the session cookie. Without it `/api/...` answers 503.             |
| `TRELLIS_SESSION_SECRET_PREVIOUS`  | runtime | Optional. The key before a rotation, accepted for decryption only.                                   |
| `TRELLIS_ACCESS_TOKEN_TTL_SECONDS` | runtime | Optional. Backend access-token lifetime in seconds (default 900).                                    |
| `TRELLIS_PUBLIC_ORIGIN`            | runtime | Optional. Public origin of the app for the write-origin check; otherwise forwarded headers are used. |
| `NEXT_PUBLIC_MOCK_DOMAINS`         | build   | `true` serves the in-browser mock backend, for demos only.                                           |

`TRELLIS_SESSION_SECRET` is a Workers secret (`openssl rand -base64 32`, then
`wrangler secret put TRELLIS_SESSION_SECRET`), never a `vars` entry. To rotate it, put the new key in
`TRELLIS_SESSION_SECRET`, move the old one to `TRELLIS_SESSION_SECRET_PREVIOUS`, and remove that after
the 30-day refresh window.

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
