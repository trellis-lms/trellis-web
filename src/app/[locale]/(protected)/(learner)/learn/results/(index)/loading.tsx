import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { OverviewSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  const t = useTranslations("learnerRounds.results");
  return (
    <RouteLoading title={t("title")} description={t("description")}>
      <OverviewSkeleton />
    </RouteLoading>
  );
}
