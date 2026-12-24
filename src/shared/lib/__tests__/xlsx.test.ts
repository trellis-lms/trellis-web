import { describe, expect, it } from "vitest";
import { writeXlsx, type SheetCell } from "../xlsx";

const written = (cell: SheetCell) =>
  new TextDecoder().decode(
    writeXlsx({ name: "A/B", widths: [10], merges: [], frozenRows: 1, rows: [[cell]] }),
  );

describe("writeXlsx", () => {
  it("keeps text that looks like a formula or a number as text", () => {
    expect(written({ value: "=1+1", look: "text" })).toContain(
      't="inlineStr"><is><t xml:space="preserve">=1+1<',
    );
    expect(written({ value: "007", look: "text" })).toContain('<t xml:space="preserve">007<');
  });

  it("escapes markup and drops characters a sheet cannot hold", () => {
    expect(written({ value: "A & <b>\u0001", look: "text" })).toContain("A &amp; &lt;b&gt;</t>");
    expect(written({ value: null, look: "text" })).toContain('<sheet name="A B"');
  });
});
