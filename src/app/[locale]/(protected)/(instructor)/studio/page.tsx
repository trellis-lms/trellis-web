import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";

/** `/studio` has no screen of its own since courses were retired; it opens the teacher's home. */
export default async function StudioRoute({ params }: { params: Promise<{ locale: Locale }> }) {
  redirect({ href: STUDIO_ROUTES.studioHome, locale: (await params).locale });
}
