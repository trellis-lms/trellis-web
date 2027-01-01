import { RouteLoading } from "@/shared/loading/RouteLoading";
import { BlockSkeleton, HeadingSkeleton } from "@/ui/loading/SkeletonBlocks";

export default function Loading() {
  return (
    <RouteLoading>
      <div className="flex min-w-0 flex-col gap-4">
        <HeadingSkeleton />
        <BlockSkeleton className="h-32" from={2} />
      </div>
    </RouteLoading>
  );
}
