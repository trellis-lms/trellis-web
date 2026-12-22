import type { InstructorModel } from "./instructor.types";

/** Who a home's getting-started card is for; the two roles keep separate hidden states. */
export const START_GUIDE_ROLES = { TEACHER: "teacher", STUDENT: "student" } as const;
export type StartGuideRole = (typeof START_GUIDE_ROLES)[keyof typeof START_GUIDE_ROLES];

export function startGuideKey(role: StartGuideRole, ownerId: string): string {
  return `${role}:${ownerId}`;
}

export function isStartGuideHidden(model: InstructorModel, role: StartGuideRole, ownerId: string): boolean {
  return model.startGuideHidden.includes(startGuideKey(role, ownerId));
}

/** Hiding is per person and role. The card also goes by itself once every step is done. */
export function hideStartGuide(
  model: InstructorModel,
  role: StartGuideRole,
  ownerId: string,
): InstructorModel {
  const key = startGuideKey(role, ownerId);
  return model.startGuideHidden.includes(key)
    ? model
    : { ...model, startGuideHidden: [...model.startGuideHidden, key] };
}
