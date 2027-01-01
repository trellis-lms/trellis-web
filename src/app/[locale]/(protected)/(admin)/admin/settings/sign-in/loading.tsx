import { RouteLoading } from "@/shared/loading/RouteLoading";
import { FormSkeleton } from "@/ui/loading/SkeletonShapes";

export default function Loading() {
  return (
    <RouteLoading>
      <FormSkeleton />
    </RouteLoading>
  );
}
