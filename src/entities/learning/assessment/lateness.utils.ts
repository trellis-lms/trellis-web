/** Work finished after its due date. Work with no due date is never late. */
export function isFinishedLate(finishedAt: string | null | undefined, dueAt: string): boolean {
  return Boolean(finishedAt && dueAt && Date.parse(finishedAt) > Date.parse(dueAt));
}
