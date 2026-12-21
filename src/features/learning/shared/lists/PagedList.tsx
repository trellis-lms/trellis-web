"use client";
import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { FIRST_PAGE, FIRST_URL_PAGE } from "@/shared/constants/pagination";
import { usePagination } from "@/shared/hooks/usePagination";

// Most lists fit on one page, so the pager loads only for the longer ones, its row kept free meanwhile.
const Pagination = dynamic(() => import("@astryxdesign/core/Pagination").then((mod) => mod.Pagination), {
  loading: () => <div className="h-8" />,
});

/**
 * A list shown one page at a time, with the pager under it only when there is more than one page.
 * The items are already in the browser (mock store), so paging is in memory.
 */
export function PagedList<T>({
  items,
  pageSize,
  children,
}: {
  items: readonly T[];
  pageSize: number;
  children: (pageItems: readonly T[]) => ReactNode;
}) {
  const t = useTranslations("shell"),
    pagination = usePagination({ pageSize });
  const lastPage = Math.max(FIRST_PAGE, Math.ceil(items.length / pageSize) - 1);
  // The list can shrink under the reader (a round closes, a student leaves): stay on a real page.
  const page = Math.min(pagination.page, lastPage);
  const start = page * pageSize;
  return (
    <>
      {children(items.slice(start, start + pageSize))}
      {items.length > pageSize ? (
        <Pagination
          size="sm"
          label={t("pagination")}
          page={page + FIRST_URL_PAGE}
          pageSize={pageSize}
          totalItems={items.length}
          onChange={(next) => pagination.setPage(next - FIRST_URL_PAGE)}
        />
      ) : null}
    </>
  );
}
