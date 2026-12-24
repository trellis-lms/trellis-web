"use client";
import { useState, type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { SlidersHorizontal } from "@/ui/icons/lucide";

/**
 * A list's filters on a phone: one button, and the fields in a dialog, so the rows stay on the first
 * screen. Each choice applies at once. Hidden from `sm` up, where the page shows the fields itself.
 */
export function PhoneFilterDialog({
  title,
  toggleLabel,
  clearLabel,
  doneLabel,
  onClear,
  children,
}: {
  title: string;
  /** Says how many filters are on, since they are out of sight. */
  toggleLabel: string;
  clearLabel: string;
  doneLabel: string;
  /** Left out while no filter is on. */
  onClear?: () => void;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <span className="self-start sm:hidden">
      <Button
        variant="secondary"
        size="sm"
        icon={<SlidersHorizontal />}
        label={toggleLabel}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      />
      {isOpen ? (
        <Dialog isOpen purpose="info" onOpenChange={setIsOpen}>
          <DialogHeader title={title} onOpenChange={setIsOpen} />
          <div className="flex min-w-0 flex-col gap-4 p-4">
            {children}
            <div className="flex flex-wrap justify-end gap-2">
              {onClear ? <Button variant="ghost" label={clearLabel} onClick={onClear} /> : null}
              <Button variant="primary" label={doneLabel} onClick={() => setIsOpen(false)} />
            </div>
          </div>
        </Dialog>
      ) : null}
    </span>
  );
}
