"use client";
import { useStableValue } from "@/shared/hooks/useStableValue";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { RichTextEditor } from "@/ui/editor/RichTextEditor";
import { RICH_LABEL_KEYS, type RichTextEditorProps } from "@/ui/editor/richText.types";
export function InstructorRichTextField(props: Omit<RichTextEditorProps, "labels">) {
  const assets = useStableValue(props.assets);
  const t = useTranslations("richText");
  const labels = useMemo(
    () =>
      Object.fromEntries(RICH_LABEL_KEYS.map((key) => [key, t(key)])) as Record<
        (typeof RICH_LABEL_KEYS)[number],
        string
      >,
    [t],
  );
  return <RichTextEditor {...props} assets={assets} labels={labels} />;
}
