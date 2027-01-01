import { RouteLoading } from "@/shared/loading/RouteLoading";
import { CardSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  return (
    <RouteLoading>
      <CardSkeleton />
    </RouteLoading>
  );
}
