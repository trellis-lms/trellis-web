"use client";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { SlidersHorizontal } from "@/ui/icons/lucide";
import { cn } from "../lib/cn";

export const FILTER_DIALOG_FROM = { PHONE: "phone", ALWAYS: "always" } as const;
export type FilterDialogFrom = (typeof FILTER_DIALOG_FROM)[keyof typeof FILTER_DIALOG_FROM];

export const FilterDialogPropsDefaults = { showFrom: FILTER_DIALOG_FROM.PHONE };

/**
 * A list's filters behind one button, the fields in a dialog. Each choice applies at once. By
 * default it is for phones only and hidden from `sm` up, where the page shows the fields itself;
 * `always` keeps it at every width, with the actions staying in sight while the fields scroll.
 */
export function FilterDialog({
  title,
  toggleLabel,
  clearLabel,
  doneLabel,
  onClear,
  showFrom = FilterDialogPropsDefaults.showFrom,
  width,
  className,
  children,
}: {
  title: string;
  /** Says how many filters are on, since they are out of sight. */
  toggleLabel: string;
  clearLabel: string;
  doneLabel: string;
  /** Left out while no filter is on. */
  onClear?: () => void;
  showFrom?: FilterDialogFrom;
  width?: number;
  className?: string;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const trigger = useRef<HTMLSpanElement>(null);
  const isAlways = showFrom === FILTER_DIALOG_FROM.ALWAYS;
  // The dialog leaves the page when it closes, so focus would fall to the document.
  const setOpen = (next: boolean) => {
    setIsOpen(next);
    if (!next) window.requestAnimationFrame(() => trigger.current?.querySelector("button")?.focus());
  };
  const actions = (
    <>
      {onClear ? <Button variant="ghost" label={clearLabel} onClick={onClear} /> : null}
      <Button variant="primary" label={doneLabel} onClick={() => setOpen(false)} />
    </>
  );
  return (
    <span ref={trigger} className={cn(isAlways ? "shrink-0" : "self-start sm:hidden", className)}>
      <Button
        variant="secondary"
        size="sm"
        icon={<SlidersHorizontal />}
        label={toggleLabel}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      />
      {isOpen ? (
        <Dialog isOpen purpose="info" width={width} onOpenChange={setOpen}>
          <DialogHeader title={title} onOpenChange={setOpen} />
          {isAlways ? (
            <>
              {/* The only part that scrolls, so nothing is ever drawn past the actions below it. */}
              <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4">{children}</div>
              <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border p-4">
                {actions}
              </div>
            </>
          ) : (
            <div className="flex min-w-0 flex-col gap-4 p-4">
              {children}
              <div className="flex flex-wrap justify-end gap-2">{actions}</div>
            </div>
          )}
        </Dialog>
      ) : null}
    </span>
  );
}
