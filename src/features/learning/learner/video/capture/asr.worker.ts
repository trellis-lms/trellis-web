import {
  env,
  pipeline,
  type AutomaticSpeechRecognitionPipeline,
  type ProgressInfo,
} from "@huggingface/transformers";
import { ASR_DTYPES, ASR_MODEL_ID, type AsrDevice } from "./capture.constants";
import {
  ASR_REQUESTS,
  ASR_RESPONSES,
  type AsrPhrase,
  type AsrRequest,
  type AsrResponse,
} from "./asr.messages";

/**
 * Runs Whisper off the main thread so decoding never stalls the player or the transcript.
 * The audio never leaves this worker; only model files are fetched (the browser caches them).
 */

const MODEL_TASK = "automatic-speech-recognition";
const TRANSCRIBE_TASK = "transcribe";
/** Used only if a chunk arrives before `load`, which the page does not do. */
const ASR_DEVICE_FALLBACK: AsrDevice = "wasm";

// The page never asks for local model files; skipping the probe avoids a 404 per file.
env.allowLocalModels = false;

let transcriber: Promise<AutomaticSpeechRecognitionPipeline> | undefined;

function send(message: AsrResponse): void {
  self.postMessage(message);
}

function isRequest(value: unknown): value is AsrRequest {
  if (typeof value !== "object" || value === null) return false;
  const type: unknown = Reflect.get(value, "type");
  return type === ASR_REQUESTS.LOAD || type === ASR_REQUESTS.TRANSCRIBE;
}

function onProgress(info: ProgressInfo): void {
  if (info.status === "progress_total") {
    send({ type: ASR_RESPONSES.PROGRESS, loadedBytes: info.loaded, totalBytes: info.total });
  }
}

function load(device: AsrDevice): Promise<AutomaticSpeechRecognitionPipeline> {
  transcriber ??= pipeline(MODEL_TASK, ASR_MODEL_ID, {
    device,
    dtype: ASR_DTYPES[device],
    progress_callback: onProgress,
  });
  return transcriber;
}

async function handle(request: AsrRequest): Promise<void> {
  if (request.type === ASR_REQUESTS.LOAD) {
    try {
      await load(request.device);
      send({ type: ASR_RESPONSES.READY, device: request.device });
    } catch (error) {
      transcriber = undefined;
      send({ type: ASR_RESPONSES.FAILED, chunkId: undefined, message: String(error) });
    }
    return;
  }
  try {
    const run = await (transcriber ?? load(ASR_DEVICE_FALLBACK));
    const output = await run(request.audio, {
      language: request.language,
      task: TRANSCRIBE_TASK,
      return_timestamps: true,
    });
    const phrases: AsrPhrase[] = (output.chunks ?? []).map((chunk) => ({
      text: chunk.text,
      startSeconds: chunk.timestamp[0],
      // Whisper leaves the last end open when speech runs to the end of the window.
      endSeconds: Number.isFinite(chunk.timestamp[1]) ? chunk.timestamp[1] : undefined,
    }));
    send({ type: ASR_RESPONSES.RESULT, chunkId: request.chunkId, phrases });
  } catch (error) {
    send({ type: ASR_RESPONSES.FAILED, chunkId: request.chunkId, message: String(error) });
  }
}

self.addEventListener("message", (event: MessageEvent<unknown>) => {
  if (isRequest(event.data)) void handle(event.data);
});
