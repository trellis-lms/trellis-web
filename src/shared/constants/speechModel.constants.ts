/**
 * Where the in-browser speech model of the video study's listening mode is fetched from. Shared by
 * `next.config.ts`, whose worker policy must allow exactly these hosts.
 */
export const SPEECH_MODEL_HOSTS = {
  /** The Hugging Face Hub answers model file requests... */
  hub: "https://huggingface.co",
  /** ...with redirects to its storage and CDN subdomains. */
  hubStorage: "https://*.hf.co",
  hubCdn: "https://*.huggingface.co",
  /** ONNX Runtime Web's WebAssembly build, loaded by Transformers.js for the CPU and WebGPU backends. */
  runtime: "https://cdn.jsdelivr.net",
} as const;

/** Path prefix of the bundled scripts, which also serves the speech worker's script. */
export const STATIC_SCRIPTS_PATH = "/_next/static";

/**
 * A dedicated worker is governed by the policy sent with its own script, not the page's, so the
 * bundled scripts carry this one. It only matters to the video study's speech worker: Transformers.js
 * fetches the model and ONNX Runtime, imports the runtime's glue from a blob URL, and compiles
 * WebAssembly. For an ordinary `<script>`, a policy on the script's response has no effect.
 *
 * Set by `next.config.ts` and repeated in `public/_headers`, because Cloudflare serves these files
 * without running the app.
 */
export const SPEECH_WORKER_CSP = [
  "default-src 'self'",
  `script-src 'self' blob: 'wasm-unsafe-eval' ${SPEECH_MODEL_HOSTS.runtime}`,
  `connect-src 'self' blob: data: ${SPEECH_MODEL_HOSTS.hub} ${SPEECH_MODEL_HOSTS.hubStorage} ${SPEECH_MODEL_HOSTS.hubCdn} ${SPEECH_MODEL_HOSTS.runtime}`,
  "object-src 'none'",
  "base-uri 'none'",
].join("; ");
