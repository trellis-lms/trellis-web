import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { TableSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  const t = useTranslations("adminAccess.userDirectory.list");
  return (
    <RouteLoading title={t("title")} description={t("description")}>
      <TableSkeleton />
    </RouteLoading>
  );
}
