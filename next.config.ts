import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { LOCALES } from "./src/i18n/routing";
import {
  MISTAKE_PRACTICE_PATH,
  REVIEW_SESSION_PATH,
  VIDEO_LESSON_EDITOR_PATH,
  VIDEO_LESSON_PATH,
  VIDEO_STUDY_PATH_SEGMENT,
  VIDEO_STUDY_PERMISSIONS_POLICY,
  VIDEO_STUDY_REFERRER_POLICY,
  YOUTUBE_HOSTS,
} from "./src/shared/constants/youtube.constants";
import { SPEECH_MODEL_HOSTS, STATIC_SCRIPTS_PATH } from "./src/shared/constants/speechModel.constants";
import { releaseOriginProblems } from "./src/shared/lib/releaseOrigins";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * The container image sets TRELLIS_NEXT_OUTPUT=standalone (the Dockerfile) and runs
 * `node server.js`. Left unset locally, because `next start` cannot serve a standalone build.
 */
const STANDALONE = "standalone";
const output = process.env.TRELLIS_NEXT_OUTPUT === STANDALONE ? STANDALONE : undefined;

/**
 * Comma-separated hostnames (no scheme, no port) that may load dev assets and HMR from this dev
 * server, e.g. the Mac's LAN IP when a phone opens the app. Next blocks every other host in dev, and
 * the address changes per network, so it is read from the environment instead of being committed.
 */
const DEV_ORIGINS_ENV = "TRELLIS_DEV_ALLOWED_ORIGINS";
const allowedDevOrigins = (process.env[DEV_ORIGINS_ENV] ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

/**
 * Comma-separated origins of the picture storage (presigned links), e.g. the R2 bucket endpoint or
 * the local MinIO port. Pages load pictures from it and upload pictures to it, so it joins img-src
 * and connect-src. It is not a secret: the links themselves carry the permission.
 */
const MEDIA_ORIGINS_ENV = "TRELLIS_MEDIA_ORIGINS";
const mediaOrigins = (process.env[MEDIA_ORIGINS_ENV] ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

/**
 * Comma-separated `wss://` origins of the live connection (the backend's public address), which a
 * live challenge opens straight from the browser. A development build may open any.
 */
const LIVE_ORIGINS_ENV = "TRELLIS_LIVE_ORIGINS";
const liveOrigins = (process.env[LIVE_ORIGINS_ENV] ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

// Set where an image or a Worker is built to be shipped; laptops and CI leave it unset.
if (process.env.TRELLIS_RELEASE_BUILD === "true") {
  const problems = releaseOriginProblems(process.env);
  if (problems.length > 0) {
    throw new Error(`Release build refused (docs/guide/release-features.md): ${problems.join("; ")}.`);
  }
}

const isProduction = process.env.NODE_ENV === "production";
const GLOBAL_PERMISSIONS_POLICY = "camera=(), microphone=(), display-capture=(), geolocation=()";
const GLOBAL_REFERRER_POLICY = "no-referrer";

/** Directive name -> sources, so a route can extend one directive without copying the string. */
const globalPolicy: Record<string, string[]> = {
  "default-src": ["'self'"],
  "script-src": ["'self'", "'unsafe-inline'", ...(isProduction ? [] : ["'unsafe-eval'"])],
  "style-src": ["'self'", "'unsafe-inline'"],
  // Thumbnails also show on pages reached by client-side navigation from a page loaded with this
  // policy (sign-in, the shell's other pages): the browser keeps the first document's policy.
  "img-src": ["'self'", "data:", "blob:", YOUTUBE_HOSTS.image, ...mediaOrigins],
  "font-src": ["'self'"],
  "connect-src": ["'self'", ...mediaOrigins, ...liveOrigins, ...(isProduction ? [] : ["ws:"])],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"],
};

function serializePolicy(policy: Record<string, string[]>): string {
  return Object.entries(policy)
    .map(([directive, sources]) => [directive, ...sources].join(" "))
    .join("; ");
}

/** Only the video-study routes may load the YouTube player; every other route keeps the global policy. */
const videoStudyPolicy: Record<string, string[]> = {
  ...globalPolicy,
  "script-src": [...(globalPolicy["script-src"] ?? []), YOUTUBE_HOSTS.script],
  "frame-src": [YOUTUBE_HOSTS.frame],
  // The shadowing recorder plays the learner's own take from an in-memory blob URL.
  "media-src": ["'self'", "blob:"],
};

/**
 * A dedicated worker is governed by the policy sent with its own script, not the page's, so the
 * bundled scripts carry this one. It only matters to the video study's speech worker: Transformers.js
 * fetches the model and ONNX Runtime, imports the runtime's glue from a blob URL, and compiles
 * WebAssembly. For an ordinary `<script>`, a policy on the script's response has no effect.
 */
const speechWorkerPolicy: Record<string, string[]> = {
  "default-src": ["'self'"],
  "script-src": ["'self'", "blob:", "'wasm-unsafe-eval'", SPEECH_MODEL_HOSTS.runtime],
  "connect-src": [
    "'self'",
    "blob:",
    "data:",
    SPEECH_MODEL_HOSTS.hub,
    SPEECH_MODEL_HOSTS.hubStorage,
    SPEECH_MODEL_HOSTS.hubCdn,
    SPEECH_MODEL_HOSTS.runtime,
  ],
  "object-src": ["'none'"],
  "base-uri": ["'none'"],
};

const contentSecurityPolicy = serializePolicy(globalPolicy);

/**
 * A module imported by at least this many route entries goes into one common chunk. Lower values also
 * pull in the admin preview's fixtures, which every other route would then download.
 */
const COMMON_CHUNK_MIN_ENTRIES = 40;

const nextConfig: NextConfig = {
  output,
  allowedDevOrigins,
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: {},
  webpack(config, { isServer }) {
    // Transformers.js loads ONNX Runtime from SPEECH_MODEL_HOSTS.runtime, so the copy webpack would
    // emit is never requested, and at over 25 MiB it makes Cloudflare Workers reject the upload.
    config.module?.rules?.push({
      test: /ort-wasm-[\w.-]+\.wasm$/,
      type: "asset/resource",
      generator: { emit: false },
    });
    // Keep route-specific controls out of larger shared chunks as authoring features grow.
    if (
      !isServer &&
      config.optimization?.splitChunks &&
      typeof config.optimization.splitChunks === "object"
    ) {
      config.optimization.splitChunks.minSize = 10_000;
      // The client icon adapter is also passed across RSC boundaries. Keep its
      // references in one chunk instead of tying them to unrelated route chunks.
      config.optimization.splitChunks.cacheGroups = {
        ...config.optimization.splitChunks.cacheGroups,
        trellisIcons: {
          test: /[\\/](?:lucide-react[\\/]|src[\\/]ui[\\/]icons[\\/])/,
          name: "trellis-icons",
          chunks: "all",
          enforce: true,
          priority: 40,
        },
        // With the minSize above, small modules that nearly every route imports are copied into each
        // layout and page. This group sends them to the browser once instead.
        trellisCommon: {
          // Our own source only, without the icon adapter, which trellisIcons keeps.
          test: /^(?!.*[\\/]node_modules[\\/]).*[\\/]src[\\/](?!ui[\\/]icons[\\/])/,
          type: /^javascript\//,
          name: "trellis-common",
          chunks: "initial",
          minChunks: COMMON_CHUNK_MIN_ENTRIES,
          enforce: true,
          priority: 35,
        },
      };
    }
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: GLOBAL_REFERRER_POLICY },
          { key: "Permissions-Policy", value: GLOBAL_PERMISSIONS_POLICY },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          ...(isProduction
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
            : []),
        ],
      },
      {
        // A later rule that sets the same keys wins for the paths it matches (Next.js headers docs),
        // so the rest of the site keeps the global policy above.
        source: `/:locale(${LOCALES.join("|")})/${VIDEO_STUDY_PATH_SEGMENT}/:path*`,
        headers: [
          { key: "Content-Security-Policy", value: serializePolicy(videoStudyPolicy) },
          { key: "Referrer-Policy", value: VIDEO_STUDY_REFERRER_POLICY },
          { key: "Permissions-Policy", value: VIDEO_STUDY_PERMISSIONS_POLICY },
        ],
      },
      {
        source: `/:locale(${LOCALES.join("|")})/${VIDEO_LESSON_PATH}/:path*`,
        headers: [
          { key: "Content-Security-Policy", value: serializePolicy(videoStudyPolicy) },
          { key: "Referrer-Policy", value: VIDEO_STUDY_REFERRER_POLICY },
          { key: "Permissions-Policy", value: VIDEO_STUDY_PERMISSIONS_POLICY },
        ],
      },
      // No microphone on these: none of them ever records.
      ...[REVIEW_SESSION_PATH, MISTAKE_PRACTICE_PATH, VIDEO_LESSON_EDITOR_PATH].map((path) => ({
        source: `/:locale(${LOCALES.join("|")})/${path}`,
        headers: [
          { key: "Content-Security-Policy", value: serializePolicy(videoStudyPolicy) },
          { key: "Referrer-Policy", value: VIDEO_STUDY_REFERRER_POLICY },
        ],
      })),
      {
        source: `${STATIC_SCRIPTS_PATH}/:path*`,
        headers: [{ key: "Content-Security-Policy", value: serializePolicy(speechWorkerPolicy) }],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
