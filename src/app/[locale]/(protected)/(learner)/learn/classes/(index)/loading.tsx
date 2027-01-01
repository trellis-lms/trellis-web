import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { CardsSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  const t = useTranslations("learnerClasses");
  return (
    <RouteLoading title={t("list.title")} description={t("live.intro")}>
      <CardsSkeleton count={4} />
    </RouteLoading>
  );
}
