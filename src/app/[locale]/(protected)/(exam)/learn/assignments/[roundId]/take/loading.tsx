import { RouteLoading } from "@/shared/loading/RouteLoading";
import { DetailSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  return (
    <div className="p-6">
      <RouteLoading>
        <DetailSkeleton />
      </RouteLoading>
    </div>
  );
}
