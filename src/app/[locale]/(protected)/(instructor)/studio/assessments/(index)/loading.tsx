import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { RowsSkeleton } from "@/ui/loading/SkeletonBlocks";

export default function Loading() {
  const t = useTranslations("instructor.exams");
  const tDescription = useTranslations("instructor.live");
  return (
    <RouteLoading title={t("title")} description={tDescription("examsDescription")}>
      <RowsSkeleton />
    </RouteLoading>
  );
}
