"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { WorkspaceNavigationContext } from "./WorkspaceNavigationContext";
import { useRouter } from "@/i18n/navigation";

export function WorkspaceNavigationProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("teaching");
  const locale = useLocale();
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState<string | null>(null);
  const dirty = Object.values(drafts).some(Boolean);
  // Browser unload is external to React; committed mock data otherwise lives until this account session ends.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return (
    <WorkspaceNavigationContext.Provider
      value={{
        markDirty: (key, value) => setDrafts((current) => ({ ...current, [key]: value })),
        navigate: (href) => {
          if (dirty) setPending(href);
          else router.push(href);
        },
      }}
    >
      <div
        className="contents"
        onClickCapture={(event) => {
          if (
            !dirty ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0 ||
            !(event.target instanceof Element)
          )
            return;
          const anchor = event.target.closest("a");
          if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
          const url = new URL(anchor.href, window.location.origin);
          if (url.origin !== window.location.origin || url.hash) return;
          event.preventDefault();
          event.stopPropagation();
          setPending(`${url.pathname.replace(new RegExp(`^/${locale}(?=/|$)`), "") || "/"}${url.search}`);
        }}
      >
        {children}
      </div>
      <Dialog
        isOpen={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        purpose="required"
      >
        <DialogHeader title={t("unsaved.title")} />
        <p className="mt-3 text-sm text-fg-muted">{t("unsaved.description")}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("unsaved.stay")} onClick={() => setPending(null)} />
          <Button
            variant="primary"
            label={t("unsaved.leave")}
            onClick={() => {
              const href = pending;
              setPending(null);
              setDrafts({});
              if (href) router.push(href);
            }}
          />
        </div>
      </Dialog>
    </WorkspaceNavigationContext.Provider>
  );
}
