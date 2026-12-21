import type { InstructorModel } from "@/entities/instructor/model/instructor.types";

/** Marks items read for one person; marking an item twice keeps the first time. */
export function markInboxRead(
  model: InstructorModel,
  recipientId: string,
  itemIds: readonly string[],
  readAt: string,
): InstructorModel {
  const known = new Set(
    model.inboxReads.filter((item) => item.recipientId === recipientId).map((item) => item.itemId),
  );
  const added = [...new Set(itemIds)]
    .filter((id) => !known.has(id))
    .map((itemId) => ({ recipientId, itemId, readAt }));
  return added.length ? { ...model, inboxReads: [...model.inboxReads, ...added] } : model;
}
