import { RouteLoading } from "@/shared/loading/RouteLoading";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";
import { TilesSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  return (
    <RouteLoading>
      <div className="flex min-w-0 flex-col gap-4">
        <BlockSkeleton className="h-28 rounded-dialog" />
        <TilesSkeleton from={1} />
        <BlockSkeleton className="h-40" from={5} />
      </div>
    </RouteLoading>
  );
}
