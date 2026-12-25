"use client";
import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { exitFullScreen } from "@/shared/lib/fullScreen";

/** Leaves the exam page for another one: out of full screen first, which only the paper wanted. */
export function GoTo({ href, note }: { href: string; note: string }) {
  const router = useRouter();
  useEffect(() => {
    exitFullScreen();
    router.replace(href);
  }, [router, href]);
  return (
    <p role="status" className="p-6 text-sm text-fg-muted">
      {note}
    </p>
  );
}
