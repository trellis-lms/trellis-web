# Deploy to Cloudflare Workers

The app runs on Workers through [OpenNext](https://opennext.js.org/cloudflare). Configuration:
`wrangler.jsonc`, `open-next.config.ts` and `public/_headers`. GitHub Actions does not deploy.

## Cloudflare build settings

| Setting        | Value               |
| -------------- | ------------------- |
| Build command  | `npm run cf:build`  |
| Deploy command | `npm run cf:deploy` |

Both commands must change together: the deploy step needs the `.open-next/` output of `cf:build`.
The dashboard preview command (`npx wrangler preview`) has not been verified with this setup.

## Variables

| Variable                   | When    | Meaning                                                    |
| -------------------------- | ------- | ---------------------------------------------------------- |
| `TRELLIS_BACKEND_URL`      | runtime | Backend origin. Without it `/api/...` answers 503.         |
| `NEXT_PUBLIC_MOCK_DOMAINS` | build   | `true` serves the in-browser mock backend, for demos only. |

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
