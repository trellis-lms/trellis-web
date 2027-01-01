import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { RowsSkeleton } from "@/ui/loading/SkeletonBlocks";
import { TilesSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  const t = useTranslations("videoLessons.list");
  return (
    <RouteLoading title={t("title")} description={t("description")}>
      <div className="flex min-w-0 flex-col gap-4">
        <TilesSkeleton />
        <RowsSkeleton from={4} />
      </div>
    </RouteLoading>
  );
}
