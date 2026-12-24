"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { LOCALES, type Locale } from "@/i18n/routing";
import { EventType, track } from "@/shared/lib/analytics";
import { Selector } from "@astryxdesign/core/Selector";
import { Icon } from "@astryxdesign/core/Icon";
import { Globe } from "@/ui/icons/lucide";

export function LocaleSwitcher({ isCompact = false }: { isCompact?: boolean }) {
  const t = useTranslations("common.locale");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const onChange = (next: Locale) => {
    track({ type: EventType.LocaleChanged, from: locale, to: next });
    // Read when switching, not through useSearchParams, which would force a Suspense boundary on every page.
    const { search, hash } = window.location;
    startTransition(() => router.replace(`${pathname}${search}${hash}`, { locale: next }));
  };

  return (
    <Selector
      label={t("label")}
      isLabelHidden
      variant={isCompact ? "ghost" : "secondary"}
      size="sm"
      width={isCompact ? undefined : 128}
      containerClassName={isCompact ? "w-16 shrink-0 sm:w-32" : undefined}
      renderValue={
        isCompact
          ? (option) => (
              <>
                <Icon icon={Globe} size="sm" className="sm:hidden" />
                <span className="hidden sm:inline">{option.label}</span>
              </>
            )
          : undefined
      }
      value={locale}
      onChange={(next) => onChange(next as Locale)}
      isDisabled={isPending}
      options={LOCALES.map((value) => ({ value, label: t(value) }))}
    />
  );
}
