import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { RowsSkeleton } from "@/ui/loading/SkeletonBlocks";

export default function Loading() {
  const t = useTranslations("instructor.assessments");
  return (
    <RouteLoading title={t("reviewAttempts")} description={t("reviewNote")}>
      <RowsSkeleton />
    </RouteLoading>
  );
}
