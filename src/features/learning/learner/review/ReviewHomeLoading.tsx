import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { OverviewSkeleton } from "@/ui/loading/SkeletonShapes";

export function ReviewHomeLoading() {
  const t = useTranslations("learnerReview");
  return (
    <RouteLoading title={t("title")} description={t("description")}>
      <OverviewSkeleton />
    </RouteLoading>
  );
}
