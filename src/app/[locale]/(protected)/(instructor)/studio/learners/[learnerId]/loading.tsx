import { RouteLoading } from "@/shared/loading/RouteLoading";
import { DetailSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  return (
    <RouteLoading>
      <DetailSkeleton />
    </RouteLoading>
  );
}
