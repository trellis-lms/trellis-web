import { RouteLoading } from "@/shared/loading/RouteLoading";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";
import { VideoGridSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  return (
    <RouteLoading>
      <div className="flex min-w-0 flex-col gap-4">
        <BlockSkeleton className="h-9 w-72 max-w-full rounded-control" />
        <BlockSkeleton className="h-36" />
        <BlockSkeleton className="h-9 rounded-control" from={1} />
        <VideoGridSkeleton count={8} from={2} />
      </div>
    </RouteLoading>
  );
}
