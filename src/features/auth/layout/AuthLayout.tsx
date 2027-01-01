import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@/i18n/navigation";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { BookOpenCheck, GraduationCap, Mic, Sparkles } from "@/ui/icons/lucide";

const PANEL_IMAGE = "/images/auth/library.jpg";
const PANEL_IMAGE_SIZES = "(min-width: 1024px) 50vw, 0px";
const PANEL_POINTS = [
  { key: "practice", icon: Mic },
  { key: "progress", icon: BookOpenCheck },
  { key: "personal", icon: Sparkles },
] as const;

export type AuthLayoutProps = {
  /** Locale and theme controls, supplied by the app chrome. */
  controls: ReactNode;
  children: ReactNode;
};

/**
 * The full-page frame of every authentication screen: the form column (brand, controls, the
 * screen, a footer line) and, from `lg`, a photo panel that says what the account is for. Below
 * `lg` the panel is dropped so the form is the first thing on a phone.
 */
export function AuthLayout({ controls, children }: AuthLayoutProps) {
  const t = useTranslations("auth.layout");
  const tNav = useTranslations("home.nav");

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-4">
          <Link
            href={SITE_ROUTES.home}
            className="flex items-center gap-2.5 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span
              aria-hidden
              className="grid size-9 place-items-center rounded-control bg-brand text-on-brand"
            >
              <Icon icon={GraduationCap} size="sm" />
            </span>
            <span className="text-base font-bold text-fg">{tNav("brandName")}</span>
          </Link>
          <div className="flex items-center gap-1">{controls}</div>
        </header>

        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </main>

        <footer className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-fg-subtle lg:justify-start">
          <span>{t("footer")}</span>
          <Link href={SITE_ROUTES.about} className="underline-offset-4 hover:text-fg-brand hover:underline">
            {tNav("aboutMe")}
          </Link>
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden p-3 lg:block" aria-label={t("panelLabel")}>
        <div className="relative h-full overflow-hidden rounded-dialog bg-info-subtle">
          <Image src={PANEL_IMAGE} alt="" fill priority sizes={PANEL_IMAGE_SIZES} className="object-cover" />
          <div className="absolute inset-x-6 bottom-6 flex flex-col gap-5 rounded-card bg-overlay p-7 xl:inset-x-10 xl:bottom-10">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-semibold text-on-overlay">{t("panelTitle")}</h2>
              <p className="text-sm text-on-overlay">{t("panelDescription")}</p>
            </div>
            <ul className="flex flex-col gap-3">
              {PANEL_POINTS.map(({ key, icon }) => (
                <li key={key} className="flex items-center gap-3 text-sm font-medium text-on-overlay">
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-control bg-surface text-fg"
                  >
                    <Icon icon={icon} size="sm" />
                  </span>
                  {t(`points.${key}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
