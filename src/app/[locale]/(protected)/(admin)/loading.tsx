import { AreaSkeleton } from "@/features/shell/AreaSkeleton";

/** Drawn inside the area's shell as soon as a screen is asked for. */
export default function Loading() {
  // A focus screen's panel has no gutter of its own.
  return <AreaSkeleton className="in-data-flush:p-6" />;
}
