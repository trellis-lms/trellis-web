import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { Container, CONTAINER_WIDTHS } from "@/ui/layout/Container";
import { cn } from "@/ui/lib/cn";
import { ArrowLeft, Clapperboard } from "@/ui/icons/lucide";
import { Icon } from "@astryxdesign/core/Icon";
import { AuthMenu } from "@/features/auth/forms/AuthMenu";
import { LocaleSwitcher } from "../../../_components/LocaleSwitcher";
import { ThemeToggle } from "../../../_components/ThemeToggle";

/** Minimal chrome for focus mode: a way back, the product name, preferences and account menu. */
export function VideoFocusHeader({ isWide }: { isWide: boolean }) {
  const t = useTranslations("videoStudy.focus");
  return (
    <header className="border-b border-border bg-surface">
      <Container
        width={isWide ? CONTAINER_WIDTHS.FULL : CONTAINER_WIDTHS.DEFAULT}
        className={cn("flex h-14 items-center gap-2 sm:gap-3", isWide ? "lg:px-5" : null)}
      >
        <Link
          href={VIDEO_STUDY_ROUTES.library}
          className="flex min-w-0 items-center gap-1.5 rounded-control px-2 py-1 text-sm font-medium text-fg-muted hover:bg-surface-hover hover:text-fg sm:gap-2"
        >
          <Icon icon={ArrowLeft} size="sm" className="shrink-0" />
          <span className="truncate">{t("library")}</span>
        </Link>
        <Link href={SITE_ROUTES.home} className="ml-auto flex shrink-0 items-center gap-2">
          <span className="grid size-7 place-items-center rounded-control bg-info-subtle text-fg-brand">
            <Icon icon={Clapperboard} size="sm" />
          </span>
          <span className="hidden text-base font-semibold text-fg sm:inline">{t("brand")}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <LocaleSwitcher isCompact />
          <ThemeToggle />
          <AuthMenu />
        </div>
      </Container>
    </header>
  );
}
