import { RowsSkeleton } from "@/ui/loading/SkeletonBlocks";
import { LoadingRegion } from "./LoadingRegion";

/** For a gate that stands before any screen and so cannot know its shape: plain rows. */
export function PageLoading({ className }: { className?: string }) {
  return (
    <LoadingRegion className={className}>
      <RowsSkeleton />
    </LoadingRegion>
  );
}
