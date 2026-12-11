import { PREP_LIMITS as L } from "./examPrep.constants";
const LOCAL_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
function parts(value: number, timezone: string) {
  const formatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const entries = Object.fromEntries(formatter.formatToParts(value).map((p) => [p.type, p.value]));
  return entries.year + "-" + entries.month + "-" + entries.day + "T" + entries.hour + ":" + entries.minute;
}
export function zonedLocal(value: string, timezone: string) {
  return parts(Date.parse(value), timezone);
}
export function localDate(value: string, timezone: string) {
  return zonedLocal(value, timezone).slice(0, 10);
}
export function addDate(date: string, days: number) {
  return new Date(Date.parse(date + "T12:00:00Z") + days * L.DAY_MS).toISOString().slice(0, 10);
}
/** Compare candidate offsets around the date: DST gaps/overlaps must never silently change an exam time. */
export function examInstant(local: string, timezone: string): { at: string | null; ambiguous: boolean } {
  try {
    if (!LOCAL_PATTERN.test(local)) return { at: null, ambiguous: false };
    const nominal = Date.parse(local + ":00Z");
    if (!Number.isFinite(nominal) || new Date(nominal).toISOString().slice(0, 16) !== local)
      return { at: null, ambiguous: false };
    const candidates = new Set<number>();
    for (const delta of [-L.DAY_MS, 0, L.DAY_MS]) {
      const probe = nominal + delta,
        offset = Date.parse(parts(probe, timezone) + ":00Z") - probe,
        candidate = nominal - offset;
      if (parts(candidate, timezone) === local) candidates.add(candidate);
    }
    return {
      at: candidates.size === 1 ? new Date([...candidates][0] ?? nominal).toISOString() : null,
      ambiguous: candidates.size > 1,
    };
  } catch {
    return { at: null, ambiguous: false };
  }
}
export function planDates(now: string, examAt: string, timezone: string) {
  const today = localDate(now, timezone),
    end = localDate(examAt, timezone),
    dates: string[] = [];
  for (
    let date = today;
    (date < end || (date === today && today === end)) && dates.length <= L.DAYS;
    date = addDate(date, 1)
  )
    dates.push(date);
  return dates;
}
