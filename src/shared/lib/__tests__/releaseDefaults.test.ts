import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { RELEASE_FEATURES } from "../releaseFeatures";

vi.hoisted(() => {
  for (const name of Object.keys(process.env)) {
    if (name.startsWith("NEXT_PUBLIC_FEATURE_")) vi.stubEnv(name, undefined);
  }
});

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("the image build", () => {
  it("takes every release switch as a build argument, with the default of the code", () => {
    const declared = [
      ...read("src/shared/lib/releaseFeatures.ts").matchAll(
        /(\w+): process\.env\.NEXT_PUBLIC_FEATURE_(\w+)/g,
      ),
    ];
    const dockerfile = read("Dockerfile");

    expect(declared.length).toBe(Object.keys(RELEASE_FEATURES).length);
    for (const [, key, name] of declared) {
      const variable = `NEXT_PUBLIC_FEATURE_${name}`;
      const fallback = RELEASE_FEATURES[key as keyof typeof RELEASE_FEATURES];
      expect(dockerfile).toContain(`ARG ${variable}=${fallback}\n`);
      expect(dockerfile).toContain(`${variable}=\${${variable}} `);
    }
  });
});
