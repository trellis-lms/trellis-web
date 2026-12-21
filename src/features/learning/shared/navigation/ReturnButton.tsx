"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { returnTarget } from "@/shared/navigation/returnTo";
import { ArrowLeft } from "@/ui/icons/lucide";

/**
 * The back button of a learner detail page. A detail page opens from several places (home, review,
 * a class, the list), so it returns to the page that opened it and names it; a direct visit falls
 * back to the page's own list.
 */
export function ReturnButton({ from, fallback }: { from?: string | undefined; fallback: string }) {
  const t = useTranslations("shell");
  const target = returnTarget(from, fallback);
  return (
    <span className="self-start">
      <Button
        size="sm"
        variant="ghost"
        icon={<Icon icon={ArrowLeft} size="sm" />}
        label={target.isEntry ? t(`nav.${target.item.labelKey}`) : t("back")}
        href={target.href}
      />
    </span>
  );
}
