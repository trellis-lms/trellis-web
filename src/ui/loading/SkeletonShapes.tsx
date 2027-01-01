import { cn } from "../lib/cn";
import { BlockSkeleton, HeadingSkeleton, range, RowsSkeleton, type ShapeProps } from "./SkeletonBlocks";

/**
 * The shapes a screen or a section has before its data: a route's `loading.tsx` and the section it
 * turns into draw the same one, so nothing jumps between them. Pure markup with no hooks of the
 * browser, so a `loading.tsx` adds no script of its own. `from` continues the staggered pulse.
 */

export function TilesSkeleton({ count = 4, from = 0 }: ShapeProps & { count?: 3 | 4 }) {
  return (
    <div className={cn("grid gap-3", count === 3 ? "grid-cols-3" : "grid-cols-2 lg:grid-cols-4")}>
      {range(count).map((tile) => (
        <BlockSkeleton key={tile} className="h-20" from={from + tile} />
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 6, from = 0 }: ShapeProps & { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {range(count).map((card) => (
        <BlockSkeleton key={card} className="h-32" from={from + card} />
      ))}
    </div>
  );
}

/** A video card: its thumbnail and two lines under it. */
export function VideoCardSkeleton({ from = 0 }: ShapeProps) {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface">
      <BlockSkeleton className="aspect-video h-auto rounded-none" from={from} />
      <div className="flex flex-col gap-2 p-3">
        <BlockSkeleton className="h-4 rounded-control" from={from + 1} />
        <BlockSkeleton className="h-3 w-2/3 rounded-control" from={from + 2} />
      </div>
    </div>
  );
}

export function VideoGridSkeleton({ count = 4, from = 0 }: ShapeProps & { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {range(count).map((card) => (
        <VideoCardSkeleton key={card} from={from + card} />
      ))}
    </div>
  );
}

/** The video home: its two tabs, the hero, the link form under it and the recent videos. */
export function VideoHomeSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-4 pt-2 lg:pt-4">
      <div className="flex gap-2">
        <BlockSkeleton className="h-8 w-20 rounded-control" />
        <BlockSkeleton className="h-8 w-24 rounded-control" />
      </div>
      <div className="grid gap-10 rounded-dialog bg-surface-warm px-4 py-5 md:px-12 md:py-14 lg:grid-cols-2 lg:items-center lg:gap-14">
        <div className="flex min-w-0 flex-col gap-4 md:gap-6">
          <BlockSkeleton className="hidden h-7 w-40 rounded-control md:block" />
          <div className="flex flex-col gap-2">
            <BlockSkeleton className="h-7 w-3/4 rounded-control md:h-11" from={1} />
            <BlockSkeleton className="h-7 w-2/3 rounded-control md:h-11" from={1} />
          </div>
          <div className="flex max-w-xl flex-col gap-2">
            {range(3).map((line) => (
              <BlockSkeleton key={line} className="h-4 rounded-control md:h-5" from={2} />
            ))}
          </div>
          <div className="flex flex-col gap-3">
            {range(3).map((highlight) => (
              <BlockSkeleton key={highlight} className="h-5 w-44 rounded-control" from={3} />
            ))}
          </div>
        </div>
        {/* The study screen's demo, which only a wide screen shows. */}
        <div className="hidden min-w-0 flex-col gap-2 lg:flex">
          <BlockSkeleton className="aspect-video h-auto" from={1} />
          <BlockSkeleton className="h-10 rounded-control" from={2} />
          <BlockSkeleton className="h-10 rounded-control" from={3} />
          <BlockSkeleton className="h-52" from={4} />
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 md:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <BlockSkeleton className="h-10 rounded-control sm:flex-1" from={4} />
          <BlockSkeleton className="h-10 rounded-control sm:w-36" from={5} />
          <BlockSkeleton className="h-10 rounded-control sm:w-36" from={6} />
        </div>
        <BlockSkeleton className="h-4 w-3/4 rounded-control" from={6} />
      </div>
      <BlockSkeleton className="mt-6 h-8 w-48 rounded-control" from={7} />
      <VideoGridSkeleton from={8} />
    </div>
  );
}

/** Search and filter fields over the rows they narrow. */
export function TableSkeleton({ from = 0, count = 6 }: ShapeProps & { count?: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <BlockSkeleton className="h-9 rounded-control" from={from} />
        <BlockSkeleton className="hidden h-9 rounded-control sm:block" from={from + 1} />
      </div>
      <div className="flex flex-col gap-2">
        {range(count).map((row) => (
          <BlockSkeleton key={row} className="h-12 rounded-control" from={from + 2 + row} />
        ))}
      </div>
    </div>
  );
}

/** Labelled fields and the button that saves them. */
export function FormSkeleton({ from = 0, count = 3 }: ShapeProps & { count?: number }) {
  return (
    <div className="flex max-w-2xl min-w-0 flex-col gap-5">
      {range(count).map((field) => (
        <div key={field} className="flex flex-col gap-2">
          <BlockSkeleton className="h-4 w-32 rounded-control" from={from + field} />
          <BlockSkeleton className="h-10 rounded-control" from={from + field} />
        </div>
      ))}
      <BlockSkeleton className="h-9 w-32 rounded-control" from={from + count} />
    </div>
  );
}

/** One thing opened: its header card, then what belongs to it. */
export function DetailSkeleton({ from = 0 }: ShapeProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <BlockSkeleton className="h-28" from={from} />
      <BlockSkeleton className="h-9 w-72 max-w-full rounded-control" from={from + 1} />
      <BlockSkeleton className="h-64" from={from + 2} />
    </div>
  );
}

/** Figures over a list: review, mistakes, self-study. */
export function OverviewSkeleton({ tiles = 3 }: { tiles?: 3 | 4 }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <TilesSkeleton count={tiles} />
      <RowsSkeleton count={4} from={tiles} />
    </div>
  );
}

/** A student's or teacher's home: greeting, figures, then the work beside a narrow column. */
export function HomeSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <HeadingSkeleton />
      <TilesSkeleton from={2} />
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <RowsSkeleton count={4} from={6} />
        <BlockSkeleton className="h-56" from={8} />
      </div>
    </div>
  );
}

/** The conversation list beside the open conversation. */
export function ChatSkeleton() {
  return (
    <div className="grid min-w-0 gap-3 lg:grid-cols-3">
      <BlockSkeleton className="h-96" />
      <BlockSkeleton className="hidden h-96 lg:col-span-2 lg:block" from={1} />
    </div>
  );
}

/** One card to answer or read, in a column of its own. */
export function CardSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-4">
      <BlockSkeleton className="h-4 rounded-control" />
      <BlockSkeleton className="h-72" from={1} />
      <BlockSkeleton className="h-12 rounded-control" from={2} />
    </div>
  );
}

/** The section list beside the section's own fields. */
export function SettingsSkeleton() {
  return (
    <div className="grid min-w-0 gap-6 md:grid-cols-[14rem_minmax(0,1fr)]">
      <RowsSkeleton count={4} />
      <FormSkeleton from={4} />
    </div>
  );
}
