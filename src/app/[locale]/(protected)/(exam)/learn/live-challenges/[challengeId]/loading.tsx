import { RouteLoading } from "@/shared/loading/RouteLoading";
import { CardSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  return (
    <div className="p-6">
      <RouteLoading>
        <CardSkeleton />
      </RouteLoading>
    </div>
  );
}
