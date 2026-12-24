import { describe, expect, it } from "vitest";
import {
  createExamPictureStore,
  memoryPictureBackend,
  type PictureBackend,
  type StoredExamImage,
} from "../examPictures";

const picture = (body: string): StoredExamImage => ({
  blob: new Blob([body], { type: "image/webp" }),
  width: 4,
  height: 3,
});

const saved = async (store: ReturnType<typeof createExamPictureStore>, draftId: string) => {
  const result = await store.save(draftId, picture(draftId));
  if (!result.ok) throw new Error("not saved");
  return result.id;
};

const refusing = async () => {
  throw new Error("refused");
};

describe("exam picture store", () => {
  it("keys a picture by draft and ref and reads it back by ref", async () => {
    const backend = memoryPictureBackend();
    const store = createExamPictureStore(backend);
    const id = await saved(store, "d1");

    expect(id).toMatch(/^local-[a-z0-9]{8}$/);
    expect(await backend.keys()).toEqual([`d1/${id}`]);
    expect((await store.read(id))?.width).toBe(4);
    expect(await store.read("local-unknown")).toBeUndefined();
  });

  it("forgets the given refs and discards only the given draft", async () => {
    const store = createExamPictureStore(memoryPictureBackend());
    const sent = await saved(store, "d1");
    const unused = await saved(store, "d1");
    const other = await saved(store, "d2");

    await store.forget([sent]);
    expect(await store.read(sent)).toBeUndefined();
    expect(await store.read(unused)).toBeDefined();

    await store.discardDraft("d1");
    expect(await store.read(unused)).toBeUndefined();
    expect(await store.read(other)).toBeDefined();
  });

  it("keeps pictures in memory when the browser refuses its database", async () => {
    const store = createExamPictureStore({
      keys: refusing,
      get: refusing,
      put: refusing,
      delete: refusing,
    });
    const id = await saved(store, "d1");

    expect(await store.read(id)).toBeDefined();
  });

  it("says so when there is no room for a picture", async () => {
    const full: PictureBackend = { ...memoryPictureBackend(), put: refusing };

    expect(await createExamPictureStore(full).save("d1", picture("x"))).toEqual({ ok: false });
  });

  it("tells subscribers when pictures change", async () => {
    const store = createExamPictureStore(memoryPictureBackend());
    let calls = 0;
    const stop = store.subscribe(() => (calls += 1));
    const id = await saved(store, "d1");
    await store.forget([id]);
    stop();
    await saved(store, "d1");

    expect(calls).toBe(2);
  });
});
