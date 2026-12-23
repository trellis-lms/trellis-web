"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { useRouter } from "@/i18n/navigation";

/** Marks the extra history entry the guard sits on, so Back lands on this same page first. */
const GUARD_STATE_KEY = "unsavedGuard";
/** What is waiting for an answer when the browser's Back button, not a link, was used. */
const BACK = Symbol("back");

const onGuardEntry = () => Boolean(window.history.state?.[GUARD_STATE_KEY]);
const pushGuardEntry = () =>
  window.history.pushState({ ...window.history.state, [GUARD_STATE_KEY]: true }, "", window.location.href);

/**
 * Asks before unsaved work is left: closing or reloading the tab, the browser's Back button, and any
 * link of the page or its frame. The listener is on the document because the sidebar and top bar sit
 * outside the page.
 */
export function UnsavedGuard({ isDirty }: { isDirty: boolean }) {
  const t = useTranslations("teaching.unsaved");
  const locale = useLocale();
  const router = useRouter();
  const [pending, setPending] = useState<string | typeof BACK | null>(null);
  const isLeaving = useRef(false);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    const intercept = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const anchor = event.target instanceof Element ? event.target.closest("a") : null;
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.origin);
      if (url.origin !== window.location.origin || url.hash) return;
      event.preventDefault();
      event.stopPropagation();
      setPending(`${url.pathname.replace(new RegExp(`^/${locale}(?=/|$)`), "") || "/"}${url.search}`);
    };
    const goBack = () => {
      if (isLeaving.current) return;
      pushGuardEntry();
      setPending(BACK);
    };
    if (!onGuardEntry()) pushGuardEntry();
    window.addEventListener("popstate", goBack);
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", intercept, true);
    return () => {
      window.removeEventListener("popstate", goBack);
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", intercept, true);
    };
  }, [isDirty, locale]);

  if (pending === null) return null;
  return (
    <Dialog isOpen purpose="required" onOpenChange={(open) => !open && setPending(null)}>
      <DialogHeader title={t("title")} />
      <p className="mt-3 text-sm text-fg-muted">{t("description")}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" label={t("stay")} onClick={() => setPending(null)} />
        <Button
          variant="primary"
          label={t("leave")}
          onClick={() => {
            setPending(null);
            if (pending === BACK) {
              isLeaving.current = true;
              // Past the guard entry and past this page.
              window.history.go(-2);
              return;
            }
            // Replacing drops the guard entry, so Back from the next page does not stop here twice.
            if (onGuardEntry()) router.replace(pending);
            else router.push(pending);
          }}
        />
      </div>
    </Dialog>
  );
}
