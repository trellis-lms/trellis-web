import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { TableSkeleton } from "@/ui/loading/SkeletonShapes";

export function WordListLoading() {
  const t = useTranslations("learnerReview.wordList");
  return (
    <RouteLoading title={t("title")}>
      <TableSkeleton />
    </RouteLoading>
  );
}
