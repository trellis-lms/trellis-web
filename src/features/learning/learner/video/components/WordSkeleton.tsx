import { Skeleton } from "@astryxdesign/core/Skeleton";

/** The word popup's shape while its code arrives. */
export function WordSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-6 w-1/2 rounded-control" />
      <Skeleton className="h-4 w-full rounded-control" />
      <Skeleton className="h-16 w-full rounded-control" />
      <Skeleton className="h-8 w-full rounded-control" />
    </div>
  );
}
