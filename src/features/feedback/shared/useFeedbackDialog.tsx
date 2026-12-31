"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const FeedbackDialog = dynamic(() => import("./FeedbackDialog").then((module) => module.FeedbackDialog), {
  ssr: false,
});

/** Opens the one feedback dialog: render `dialog` once, call `open` from any control. */
export function useFeedbackDialog() {
  const [isOpen, setIsOpen] = useState(false);
  return {
    open: () => setIsOpen(true),
    dialog: isOpen ? <FeedbackDialog onClose={() => setIsOpen(false)} /> : null,
  };
}
