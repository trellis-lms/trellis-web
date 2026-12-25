import type { HomeBlock } from "@/entities/learning/home/home.types";

/** One block as the backend answers it: a read that throws leaves this block out and the rest in. */
export function homeBlock<T>(read: () => T): HomeBlock<T> {
  try {
    return { available: true, data: read() };
  } catch (error) {
    console.error("[mocks] a home block could not be built", error);
    return { available: false };
  }
}
