import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { SettingsSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  const t = useTranslations("account");
  return (
    <RouteLoading title={t("title")} description={t("description")}>
      <SettingsSkeleton />
    </RouteLoading>
  );
}
