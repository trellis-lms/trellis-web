export const CALENDAR_KINDS = ["review", "class", "practice", "deadline"] as const;
export type CalendarKind = (typeof CALENDAR_KINDS)[number];
export type CalendarEvent = {
  id: string;
  day: number;
  kind: CalendarKind;
  title: "vocabulary" | "speaking" | "listening" | "writing" | "shadowing" | "assignment" | "reading";
  time: string;
  placement: string;
  customTitle?: string;
};
export const KIND_STYLES: Record<CalendarKind, string> = {
  review: "bg-tint-mint",
  class: "bg-info-subtle",
  practice: "bg-tint-amber",
  deadline: "bg-tint-rose",
};
export const KIND_DOTS: Record<CalendarKind, string> = {
  review: "bg-success",
  class: "bg-info",
  practice: "bg-warning",
  deadline: "bg-brand",
};
export const CALENDAR_EVENTS: readonly CalendarEvent[] = [
  {
    id: "v1",
    day: 0,
    kind: "review",
    title: "vocabulary",
    time: "09:00 – 10:00",
    placement: "row-start-1 row-span-2",
  },
  {
    id: "s1",
    day: 0,
    kind: "class",
    title: "speaking",
    time: "14:00 – 15:30",
    placement: "row-start-11 row-span-3",
  },
  {
    id: "l1",
    day: 1,
    kind: "practice",
    title: "listening",
    time: "10:00 – 11:30",
    placement: "row-start-3 row-span-3",
  },
  {
    id: "v2",
    day: 1,
    kind: "review",
    title: "vocabulary",
    time: "16:00 – 17:00",
    placement: "row-start-15 row-span-2",
  },
  {
    id: "s2",
    day: 2,
    kind: "class",
    title: "speaking",
    time: "09:00 – 10:30",
    placement: "row-start-1 row-span-3",
  },
  {
    id: "v3",
    day: 2,
    kind: "review",
    title: "vocabulary",
    time: "13:00 – 14:00",
    placement: "row-start-9 row-span-2",
  },
  {
    id: "sh1",
    day: 2,
    kind: "practice",
    title: "shadowing",
    time: "17:00 – 18:00",
    placement: "row-start-17 row-span-2",
  },
  {
    id: "w1",
    day: 3,
    kind: "class",
    title: "writing",
    time: "11:00 – 12:30",
    placement: "row-start-5 row-span-3",
  },
  {
    id: "r1",
    day: 3,
    kind: "practice",
    title: "reading",
    time: "16:00 – 17:00",
    placement: "row-start-15 row-span-2",
  },
  {
    id: "v4",
    day: 4,
    kind: "review",
    title: "vocabulary",
    time: "09:00 – 10:00",
    placement: "row-start-1 row-span-2",
  },
  {
    id: "a1",
    day: 4,
    kind: "deadline",
    title: "assignment",
    time: "14:00 – 15:00",
    placement: "row-start-11 row-span-2",
  },
  {
    id: "s3",
    day: 5,
    kind: "class",
    title: "speaking",
    time: "10:00 – 11:30",
    placement: "row-start-3 row-span-3",
  },
  {
    id: "r2",
    day: 5,
    kind: "practice",
    title: "reading",
    time: "15:00 – 16:00",
    placement: "row-start-13 row-span-2",
  },
];
export const HOUR_LABELS = Array.from({ length: 11 }, (_, index) => `${index + 9}:00`);
export const BASE_MONDAY = new Date("2026-12-14T12:00:00+07:00");
// Events this tall have room for a third line (teacher, place).
export const LONG_EVENT_SPAN = "row-span-3";
export const DAY_MS = 86_400_000;
export const WEEK_DAYS = 7;
export const DEMO_TODAY_INDEX = 2;
