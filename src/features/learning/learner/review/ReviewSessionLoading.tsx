import { RouteLoading } from "@/shared/loading/RouteLoading";
import { CardSkeleton } from "@/ui/loading/SkeletonShapes";

export function ReviewSessionLoading() {
  return (
    <RouteLoading>
      <CardSkeleton />
    </RouteLoading>
  );
}
