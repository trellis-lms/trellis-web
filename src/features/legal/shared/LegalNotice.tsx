import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";

/**
 * What creating an account agrees to, under the sign-in and sign-up forms. The links open a new tab
 * so that what has been typed into the form stays.
 */
export function LegalNotice() {
  const t = useTranslations("auth");
  const linkTo = (href: string) => (chunks: ReactNode) => (
    <Link href={href} target="_blank" className="font-medium text-fg-brand underline underline-offset-4">
      {chunks}
    </Link>
  );
  const notice = t.rich("legalNotice", {
    terms: linkTo(SITE_ROUTES.terms),
    privacy: linkTo(SITE_ROUTES.privacy),
  });
  return <p className="text-center text-xs leading-relaxed text-fg-muted">{notice}</p>;
}
