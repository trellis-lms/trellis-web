import type { AdminFeedback } from "@/entities/feedback/feedback.types";

const DAY_MS = 86_400_000;

export function seedFeedback(): AdminFeedback[] {
  const at = (daysAgo: number) => new Date(Date.now() - daysAgo * DAY_MS).toISOString();
  const sender = { id: "u-member", displayName: "Minh Anh", email: "member@example.test" };
  return [
    {
      id: "2",
      kind: "PROBLEM",
      state: "NEW",
      message: "The exam timer is hard to see on a phone.",
      pagePath: "/learn/assignments",
      uiLanguage: "en",
      version: 0,
      createdAt: at(1),
      updatedAt: at(1),
      sender,
    },
    {
      id: "1",
      kind: "IDEA",
      state: "SEEN",
      message: "Please let me sort my words by the day I saved them.",
      uiLanguage: "vi",
      version: 1,
      createdAt: at(4),
      updatedAt: at(3),
      sender,
    },
  ];
}
