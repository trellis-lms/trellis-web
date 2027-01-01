import { RouteLoading } from "@/shared/loading/RouteLoading";
import { CardSkeleton } from "@/ui/loading/SkeletonShapes";

export function MistakePracticeLoading() {
  return (
    <RouteLoading>
      <CardSkeleton />
    </RouteLoading>
  );
}
