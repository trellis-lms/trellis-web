import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { CardsSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  const t = useTranslations("teaching.classes");
  return (
    <RouteLoading title={t("title")} description={t("live.intro")}>
      <CardsSkeleton />
    </RouteLoading>
  );
}
