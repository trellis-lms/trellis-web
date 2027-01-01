import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { FormSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  const t = useTranslations("adminTranslation");
  return (
    <RouteLoading title={t("title")} description={t("description")}>
      <FormSkeleton />
    </RouteLoading>
  );
}
