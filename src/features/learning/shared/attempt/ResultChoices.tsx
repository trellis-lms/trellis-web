import { MathText } from "@/features/learning/shared/math/MathText";
import { useTranslations } from "next-intl";
import { cn } from "@/ui/lib/cn";
import { Badge } from "@astryxdesign/core/Badge";

/** An option of a released result: the student's pick, right or wrong, and a key the student missed. */
const CHOICE_TONES = {
  // Without the key a pick is neither right nor wrong yet.
  CHOSEN_UNKNOWN: "border-border-strong bg-info-subtle",
  CHOSEN_RIGHT: "border-success bg-success-subtle",
  CHOSEN_WRONG: "border-danger bg-danger-subtle",
  KEY: "border-success",
  OTHER: "border-border",
} as const;
// Options are lettered A, B, C… in the order the student saw them on the exam page.
const LETTER_A = 65;
// Choices this short still read well side by side.
const SHORT_CHOICE = 40;
const choiceLetter = (index: number) => String.fromCharCode(LETTER_A + index);

/**
 * The lettered choices of one single- or multiple-choice question. `keyIds` is `undefined` when the
 * round's release rules withhold the answer key (or hide it for a wrong answer): then only the
 * student's own pick is marked and nothing says which option was right.
 */
export function ResultChoices({
  choices,
  chosenIds,
  keyIds,
  isForTeacher = false,
}: {
  choices: readonly { id: string; text: string }[];
  chosenIds: readonly string[];
  keyIds: readonly string[] | undefined;
  /** The marks speak about the student instead of to them. */
  isForTeacher?: boolean;
}) {
  const t = useTranslations("learnerRounds.result");
  return (
    <ol
      className={cn(
        "grid gap-2",
        choices.every((choice) => choice.text.length <= SHORT_CHOICE && !choice.text.includes("\n")) &&
          "md:grid-cols-2",
      )}
      aria-label={t("choices")}
    >
      {choices.map((choice, index) => {
        const chosen = chosenIds.includes(choice.id),
          isKey = keyIds?.includes(choice.id) ?? false;
        const tone = chosen
          ? keyIds && !isKey
            ? CHOICE_TONES.CHOSEN_WRONG
            : keyIds
              ? CHOICE_TONES.CHOSEN_RIGHT
              : CHOICE_TONES.CHOSEN_UNKNOWN
          : isKey
            ? CHOICE_TONES.KEY
            : CHOICE_TONES.OTHER;
        return (
          <li
            key={choice.id}
            className={`flex min-w-0 items-baseline gap-3 rounded-control border px-3 py-2 text-sm ${tone}`}
          >
            <span className="font-semibold">{choiceLetter(index)}</span>
            {/* The marks sit at the end of the line; they drop under an option too long to share the line. */}
            <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="min-w-0 flex-auto break-words whitespace-pre-wrap">
                <MathText text={choice.text} />
              </span>
              {chosen || isKey ? (
                <span className="flex shrink-0 flex-wrap gap-1">
                  {chosen ? (
                    <Badge variant="info" label={t(isForTeacher ? "theirChoice" : "yourChoice")} />
                  ) : null}
                  {isKey ? <Badge variant="success" label={t("correctChoice")} /> : null}
                </span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
