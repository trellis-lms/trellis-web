import { RouteLoading } from "@/shared/loading/RouteLoading";
import { HeadingSkeleton } from "@/ui/loading/SkeletonBlocks";
import { FormSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  return (
    <RouteLoading>
      <div className="flex min-w-0 flex-col gap-4">
        <HeadingSkeleton />
        <FormSkeleton count={4} />
      </div>
    </RouteLoading>
  );
}
