import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { INTRO_VIDEOS, INTRO_VIDEO_CACHE, INTRO_VIDEO_PATH } from "../../constants/introVideo.constants";
import { SPEECH_WORKER_CSP } from "../../constants/speechModel.constants";

/** Far under Cloudflare's 25 MiB per asset: a film that grows past this is slow on a phone. */
const MAX_FILM_BYTES = 6 * 1024 * 1024;

describe("the files Cloudflare serves without the app", () => {
  it("carry the speech worker's policy that next.config.ts sets elsewhere", () => {
    const headers = readFileSync(join(process.cwd(), "public/_headers"), "utf8");

    expect(headers).toContain(`\n  Content-Security-Policy: ${SPEECH_WORKER_CSP}\n`);
  });
});

describe("the introduction films", () => {
  it("are all there, small enough to serve, and cached as next.config.ts says", () => {
    const headers = readFileSync(join(process.cwd(), "public/_headers"), "utf8");
    expect(headers).toContain(`\n  Cache-Control: ${INTRO_VIDEO_CACHE}\n`);
    // Without this the proxy sends a film to a locale path that does not exist.
    const proxy = readFileSync(join(process.cwd(), "src/proxy.ts"), "utf8");
    expect(proxy).toContain(`|${INTRO_VIDEO_PATH.slice(1)}/|`);

    for (const file of Object.values(INTRO_VIDEOS).flatMap((film) => Object.values(film))) {
      expect(statSync(join(process.cwd(), "public", file)).size, file).toBeLessThan(MAX_FILM_BYTES);
    }
  });
});
