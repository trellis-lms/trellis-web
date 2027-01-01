import { useTranslations } from "next-intl";
import { RouteLoading } from "@/shared/loading/RouteLoading";
import { ChatSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  const t = useTranslations("messaging");
  return (
    <RouteLoading title={t("title")} description={t("description")}>
      <ChatSkeleton />
    </RouteLoading>
  );
}
