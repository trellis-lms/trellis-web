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
