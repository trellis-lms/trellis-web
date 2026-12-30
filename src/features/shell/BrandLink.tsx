import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { GraduationCap } from "@/ui/icons/lucide";
import { Link } from "@/i18n/navigation";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { cn } from "@/ui/lib/cn";

/**
 * The shell's way back to the public home page, from the sidebar and from the top bar alike. The
 * name can be hidden where there is no room; the link keeps it for screen readers.
 */
export function BrandLink({ className, nameClassName }: { className?: string; nameClassName?: string }) {
  const t = useTranslations("shell");
  return (
    <Link href={SITE_ROUTES.home} className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <span className="grid size-9 shrink-0 place-items-center rounded-control bg-brand text-on-brand">
        <Icon icon={GraduationCap} size="md" />
      </span>
      <span className={cn("truncate text-lg font-semibold text-fg", nameClassName)}>{t("brand")}</span>
    </Link>
  );
}
