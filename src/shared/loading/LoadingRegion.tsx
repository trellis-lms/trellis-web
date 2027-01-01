import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { cn } from "@/ui/lib/cn";

/** Names a group of skeletons for a screen reader; they are only pictures by themselves. */
export function LoadingRegion({ children, className }: { children: ReactNode; className?: string }) {
  const t = useTranslations("shell.closed");
  return (
    <div role="status" aria-busy="true" aria-label={t("loading")} className={cn("w-full min-w-0", className)}>
      {children}
    </div>
  );
}
