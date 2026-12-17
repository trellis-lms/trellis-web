import { StudyCalendarPage } from "@/features/calendar/pages/StudyCalendarPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("calendar.title");
export default function CalendarPage() {
  return <StudyCalendarPage />;
}
