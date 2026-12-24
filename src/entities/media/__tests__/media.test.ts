import { describe, expect, it } from "vitest";
import {
  examImageIds,
  examImageTag,
  isImageOnlyLine,
  isLocalImage,
  replaceExamImages,
  splitImages,
} from "@/entities/learning/examText/examImage";
import { SAVED_MEDIA_REF } from "../media.constants";

describe("picture tags in exam text", () => {
  it("reads a draft picture and a saved one alike", () => {
    const text = `Câu 1. Hình nào?\n${examImageTag("local-k3f9a2x1", "hình 1")}\n${examImageTag("42", "hình 2")}`;

    expect(splitImages(text).filter((part) => part.kind === "image")).toEqual([
      { kind: "image", id: "local-k3f9a2x1", alt: "hình 1" },
      { kind: "image", id: "42", alt: "hình 2" },
    ]);
    expect(isImageOnlyLine(examImageTag("7", "hình 3"))).toBe(true);
  });

  it("tells a draft from a saved picture", () => {
    expect(isLocalImage("local-k3f9a2x1")).toBe(true);
    expect(isLocalImage("42")).toBe(false);
    expect(SAVED_MEDIA_REF.test("42")).toBe(true);
    expect(SAVED_MEDIA_REF.test("local-k3f9a2x1")).toBe(false);
  });

  it("lists each picture once, in order", () => {
    const tag = examImageTag("local-a", "hình 1");

    expect(examImageIds(`${tag} ${examImageTag("9", "hình 2")} ${tag}`)).toEqual(["local-a", "9"]);
  });

  it("points uploaded drafts at the stored picture and keeps the caption", () => {
    const text = `${examImageTag("local-a", "hình 1")} và ${examImageTag("local-b", "hình 2")}`;

    expect(replaceExamImages(text, new Map([["local-a", "15"]]))).toBe(
      `${examImageTag("15", "hình 1")} và ${examImageTag("local-b", "hình 2")}`,
    );
  });
});
