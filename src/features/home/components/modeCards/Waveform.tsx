import { cn } from "@/ui/lib/cn";

const BAR_COUNT = 30;

/** A drawn waveform, not a recording of anything; `phase` only tells two of them apart. */
export function Waveform({ phase = 0, barClassName }: { phase?: number; barClassName: string }) {
  return (
    <span aria-hidden className="my-3 flex h-14 items-center gap-1">
      {Array.from({ length: BAR_COUNT }, (_, index) => (
        <span
          key={index}
          className={cn("flex-1 rounded-full", barClassName)}
          style={{
            height: `${Math.round(16 + Math.abs(Math.sin(index * 0.6 + phase) * Math.cos(index * 0.23)) * 80)}%`,
          }}
        />
      ))}
    </span>
  );
}
