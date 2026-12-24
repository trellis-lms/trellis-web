import { expect, it } from "vitest";
import { withoutNulls } from "../withoutNulls";

it("drops empty fields at every depth and keeps zero, false and empty text", () => {
  const value = { a: null, b: 0, c: [{ d: null, e: false }, "f"], g: { h: "", i: null } };
  expect(withoutNulls(value)).toEqual({ b: 0, c: [{ e: false }, "f"], g: { h: "" } });
});
