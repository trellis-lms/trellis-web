import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SPEECH_WORKER_CSP } from "../../constants/speechModel.constants";

describe("the files Cloudflare serves without the app", () => {
  it("carry the speech worker's policy that next.config.ts sets elsewhere", () => {
    const headers = readFileSync(join(process.cwd(), "public/_headers"), "utf8");

    expect(headers).toContain(`\n  Content-Security-Policy: ${SPEECH_WORKER_CSP}\n`);
  });
});
