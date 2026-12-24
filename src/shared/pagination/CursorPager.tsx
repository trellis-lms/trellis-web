"use client";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type { CursorPages } from "@/shared/hooks/useCursorPages";

// Most lists fit on one page, so the pager loads only for the longer ones, its row kept free meanwhile.
const Pagination = dynamic(() => import("@astryxdesign/core/Pagination").then((mod) => mod.Pagination), {
  loading: () => <div className="h-8" />,
});

/** The pager under a list read with `useCursorPages`; nothing while the list fits on one page. */
export function CursorPager({ pager }: { pager: Omit<CursorPages<unknown>, "items"> }) {
  const t = useTranslations("shell");
  if (pager.totalPages <= 1) return null;
  return (
    <div className="flex justify-center">
      <Pagination
        size="sm"
        label={t("pagination")}
        page={pager.page}
        totalPages={pager.totalPages}
        isDisabled={pager.isLoading}
        onChange={(page) => void pager.goTo(page)}
      />
    </div>
  );
}
