"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Popover } from "@astryxdesign/core/Popover";
import { EXAM_FORMULA_PALETTE } from "@/entities/learning/examText/examText.constants";
import { MathText } from "@/features/learning/shared/math/MathText";
import { Sigma } from "@/ui/icons/lucide";
import { EXAM_PRESENTATION } from "./examBuilder.constants";

const PALETTE_WIDTH = 360;

/** Maths without knowing LaTeX: each button types a ready formula at the caret, showing how it will look. */
export function FormulaPalette({ onInsert }: { onInsert: (text: string, caretBack: number) => void }) {
  const t = useTranslations("examBuilder.formula");
  return (
    <Popover
      placement={EXAM_PRESENTATION.POPOVER_PLACEMENT}
      alignment={EXAM_PRESENTATION.MENU_ALIGNMENT}
      width={PALETTE_WIDTH}
      label={t("title")}
      content={
        <div className="flex flex-col gap-3">
          <span className="text-sm font-semibold text-fg">{t("title")}</span>
          <span className="text-sm text-fg-muted">{t("hint")}</span>
          <ul className="grid grid-cols-5 gap-1.5">
            {EXAM_FORMULA_PALETTE.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  aria-label={t(`items.${item.key}`)}
                  title={t(`items.${item.key}`)}
                  onClick={() => onInsert(item.insert, item.caretBack)}
                  className="flex h-11 w-full items-center justify-center rounded-control border border-border text-fg transition-colors duration-fast hover:border-border-strong hover:bg-surface-hover"
                >
                  <MathText text={item.sample} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <Button size="sm" variant="ghost" label={t("open")} icon={<Icon icon={Sigma} size="sm" />} />
    </Popover>
  );
}
