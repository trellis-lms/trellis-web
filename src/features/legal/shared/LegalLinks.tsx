import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { cn } from "@/ui/lib/cn";

const LINKS = [
  { key: "privacy", href: SITE_ROUTES.privacy },
  { key: "terms", href: SITE_ROUTES.terms },
] as const;

/** The two legal pages side by side, for the site footer and the account page. */
export function LegalLinks({ className }: { className?: string }) {
  const t = useTranslations("common.legal");
  return (
    <nav aria-label={t("label")} className={cn("flex flex-wrap gap-x-4 gap-y-2", className)}>
      {LINKS.map((link) => (
        <Link
          key={link.key}
          href={link.href}
          className="text-fg-muted underline-offset-4 transition-colors duration-fast ease-standard hover:text-fg-brand hover:underline"
        >
          {t(link.key)}
        </Link>
      ))}
    </nav>
  );
}
