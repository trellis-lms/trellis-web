import { useTranslations } from "next-intl";
import type { RoundParticipant } from "@/entities/examRounds/examRounds.types";

type Named = Pick<RoundParticipant, "name" | "detailsClearedAt">;

/** The name to show for a seat, also when there is none left: a guest's details can be cleared for good. */
export function useSeatName(): (seat: Named) => string {
  const t = useTranslations("examRounds.common");
  return ({ name, detailsClearedAt }) => name || t(detailsClearedAt ? "clearedGuest" : "someone");
}
