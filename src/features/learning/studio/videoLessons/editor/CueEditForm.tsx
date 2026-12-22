"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { naturalSplit } from "@/entities/instructor/videoLessons/videoLessons.editing";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";
import { Play } from "@/ui/icons/lucide";

type Change = { text: string; translation: string };
type Props = {
  cue: TranscriptSegment;
  translation: string;
  hasNext: boolean;
  onPlay: () => void;
  onSave: (change: Change) => void;
  onMerge: (change: Change) => void;
  onSplit: (change: Change, position: number) => void;
  onCancel: () => void;
};

/** One sentence opened in place: its words, its meaning, and where it starts and ends. */
export function CueEditForm({ cue, translation: initial, hasNext, onPlay, ...props }: Props) {
  const t = useTranslations("videoLessons.editor");
  const [text, setText] = useState(cue.text),
    [translation, setTranslation] = useState(initial);
  const field = useRef<HTMLTextAreaElement>(null);
  // Pressing the button takes the focus, so where the cursor was is remembered while typing.
  const cursor = useRef<number | null>(null);
  const change = { text, translation };
  const isEmpty = !text.trim();

  function split() {
    const at = cursor.current;
    const isInside = at !== null && text.slice(0, at).trim() !== "" && text.slice(at).trim() !== "";
    // Saving trims the sentence first, which moves every position after leading spaces.
    const lead = text.length - text.trimStart().length;
    props.onSplit(change, isInside ? at - lead : naturalSplit(text.trim()));
  }

  return (
    <form
      className="flex min-w-0 flex-col gap-3 bg-surface-sunken px-4 py-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isEmpty) props.onSave(change);
      }}
    >
      <TextArea
        ref={field}
        label={t("sentence")}
        rows={2}
        width="100%"
        hasAutoFocus
        value={text}
        onChange={setText}
        onBlur={() => {
          cursor.current = field.current?.selectionStart ?? null;
        }}
      />
      <TextInput label={t("meaning")} width="100%" value={translation} onChange={setTranslation} />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          icon={<Icon icon={Play} size="sm" />}
          label={t("listen", { from: formatMs(cue.startMs), to: formatMs(cue.endMs) })}
          onClick={onPlay}
        />
        <Button size="sm" variant="secondary" label={t("split")} isDisabled={isEmpty} onClick={split} />
        <Button
          size="sm"
          variant="secondary"
          label={t("merge")}
          isDisabled={isEmpty || !hasNext}
          onClick={() => props.onMerge(change)}
        />
      </div>
      <p className="text-xs text-fg-muted">{t("splitNote")}</p>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" label={t("cancel")} onClick={props.onCancel} />
        <Button size="sm" type="submit" variant="primary" label={t("done")} isDisabled={isEmpty} />
      </div>
    </form>
  );
}
