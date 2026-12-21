import { setRequestLocale } from "next-intl/server";
import { NewSessionPage } from "@/features/learning/studio/sessions/NewSessionPage";
import {
  NEW_SESSION_ASSESSMENT_PARAM,
  NEW_SESSION_CLASS_PARAM,
} from "@/shared/constants/routes/studio.routes";
import type { Locale } from "@/i18n/routing";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  setRequestLocale((await params).locale);
  const query = await searchParams;
  const assessment = query[NEW_SESSION_ASSESSMENT_PARAM],
    classId = query[NEW_SESSION_CLASS_PARAM];
  return (
    <NewSessionPage
      assessmentId={typeof assessment === "string" ? assessment : undefined}
      classId={typeof classId === "string" ? classId : undefined}
    />
  );
}
