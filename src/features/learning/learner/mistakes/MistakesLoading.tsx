import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { OverviewSkeleton } from "@/ui/loading/SkeletonShapes";

export function MistakesLoading() {
  const t = useTranslations("mistakes");
  return (
    <RouteLoading title={t("title")} description={t("description")}>
      <OverviewSkeleton />
    </RouteLoading>
  );
}
