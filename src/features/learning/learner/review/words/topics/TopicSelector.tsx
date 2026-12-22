"use client";

import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { isWordTopic } from "@/entities/learning/review/review.topics";
import { WORD_TOPIC_ORDER } from "@/entities/learning/review/review.topics.constants";
import type { WordTopic } from "@/entities/learning/review/review.types";

type Props = {
  label: string;
  /** Shown while nothing is chosen. */
  placeholder: string;
  value?: WordTopic | null;
  isLabelHidden?: boolean;
  isDisabled?: boolean;
  size?: "sm" | "md";
  /** `secondary` sits among buttons; the default looks like a form field. */
  variant?: "secondary";
  onChange: (topic: WordTopic) => void;
};

/** The one list of topics to choose from, wherever a word's topic is set. */
export function TopicSelector({ value, size = "sm", onChange, ...rest }: Props) {
  const t = useTranslations("learnerReview.topics.names");
  return (
    <Selector
      {...rest}
      size={size}
      value={value ?? undefined}
      onChange={(next) => {
        if (isWordTopic(next)) onChange(next);
      }}
      options={WORD_TOPIC_ORDER.map((topic) => ({ value: topic, label: t(topic) }))}
    />
  );
}
