import { Layers, Timer } from "@/ui/icons/lucide";

/**
 * Each way of practising keeps the colour it has in the exam builder, so a teacher and a student see
 * the same game, and flip cards look the same whether they come from an exam or from saved words.
 */
export const PANEL_LOOK = {
  RACE: { icon: Timer, tile: "bg-tint-amber", ink: "text-warning" },
  CARDS: { icon: Layers, tile: "bg-tint-mint", ink: "text-success" },
} as const;

/** A card on the board. In the dark theme the board and a plain card are nearly the same black, so the card is raised. */
export const BOARD_CARD_CLASS = "bg-surface dark:bg-surface-raised";
export const BOARD_CARD_BORDER = "border-border dark:border-border-strong";
