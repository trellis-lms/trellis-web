import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { RowsSkeleton } from "@/ui/loading/SkeletonBlocks";

export default function Loading() {
  const t = useTranslations("feedback.admin");
  return (
    <RouteLoading title={t("title")} description={t("description")}>
      <RowsSkeleton />
    </RouteLoading>
  );
}
