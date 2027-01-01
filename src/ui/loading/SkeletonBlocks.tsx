import { Skeleton } from "@astryxdesign/core/Skeleton";
import { cn } from "../lib/cn";

/**
 * The plainest shapes, apart from the others so that the gates every screen passes through carry
 * only these. Pure markup with no hooks of the browser. `from` continues the staggered pulse.
 */

export const range = (count: number) => Array.from({ length: count }, (_, index) => index);

export type ShapeProps = { from?: number | undefined };

/** One placeholder; size and corners come from the classes. */
export function BlockSkeleton({ className, from = 0 }: ShapeProps & { className?: string }) {
  return <Skeleton className={cn("w-full rounded-card", className)} index={from} />;
}

/** A title with its line of explanation, for a screen whose words are not known yet. */
export function HeadingSkeleton({ from = 0 }: ShapeProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <BlockSkeleton className="h-8 w-56 max-w-full rounded-control" from={from} />
      <BlockSkeleton className="h-4 w-96 max-w-full rounded-control" from={from + 1} />
    </div>
  );
}

export function RowsSkeleton({ count = 5, from = 0 }: ShapeProps & { count?: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {range(count).map((row) => (
        <BlockSkeleton key={row} className="h-16" from={from + row} />
      ))}
    </div>
  );
}
