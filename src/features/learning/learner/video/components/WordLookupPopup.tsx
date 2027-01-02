"use client";

import { createContext, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Popover } from "@astryxdesign/core/Popover";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { useVisualViewport } from "@/shared/hooks/useVisualViewport";
import { WORD_POPUP_STYLE, WORD_SHEET_QUERY } from "./wordPopup";

export type WordSheet = {
  close: () => void;
  /** A field of the sheet has the keyboard up: the sheet then fills what is left above it. */
  setTyping: (isTyping: boolean) => void;
};

/** Present only when the popup's content is shown as a phone's sheet. */
export const WordSheetContext = createContext<WordSheet | undefined>(undefined);

const SHEET_MAX_SHARE = 0.85;

function sheetStyle(height: number | undefined, offsetTop: number, isTyping: boolean): CSSProperties {
  const base: CSSProperties = { width: "100%", maxWidth: "100%", margin: 0, bottom: "auto" };
  if (height === undefined) return base;
  if (isTyping) return { ...base, top: offsetTop, height, maxHeight: height };
  // Hung from the bottom of what is visible, which browser bars may cover part of the window below.
  return {
    ...base,
    top: offsetTop + height,
    translate: "0 -100%",
    maxHeight: height * SHEET_MAX_SHARE,
    borderEndStartRadius: 0,
    borderEndEndRadius: 0,
  };
}

type WordLookupPopupProps = {
  label: string;
  content: ReactNode;
  onClose: () => void;
  /** The pressed word. */
  children: ReactNode;
};

/** What a pressed word opens: a popover beside it, or on a phone a sheet over the bottom. */
export function WordLookupPopup({ label, content, onClose, children }: WordLookupPopupProps) {
  const isSheet = useMediaQuery(WORD_SHEET_QUERY);
  if (!isSheet) {
    return (
      <Popover
        isOpen
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        label={label}
        content={content}
        width={320}
        style={WORD_POPUP_STYLE}
      >
        {children}
      </Popover>
    );
  }
  return (
    <>
      {children}
      <PhoneSheet label={label} content={content} onClose={onClose} />
    </>
  );
}

function PhoneSheet({ label, content, onClose }: Omit<WordLookupPopupProps, "children">) {
  const { height, offsetTop } = useVisualViewport();
  const [isTyping, setTyping] = useState(false);
  const sheet = useMemo(() => ({ close: onClose, setTyping }), [onClose]);
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      aria-label={label}
      width="100%"
      maxHeight="100%"
      padding={0}
      style={sheetStyle(height, offsetTop, isTyping)}
    >
      <WordSheetContext value={sheet}>{content}</WordSheetContext>
    </Dialog>
  );
}
