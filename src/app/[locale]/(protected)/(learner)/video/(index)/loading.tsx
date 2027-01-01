import { RouteLoading } from "@/shared/loading/RouteLoading";
import { VideoHomeSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  return (
    <RouteLoading>
      <VideoHomeSkeleton />
    </RouteLoading>
  );
}
