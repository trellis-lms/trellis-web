"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { proportional, pixel, Table, type TableColumn } from "@astryxdesign/core/Table";
import { MS_PER_DAY, REVIEW_STATES } from "@/entities/learning/review/review.constants";
import { effectiveDue } from "@/entities/learning/review/review.selectors";
import type { ReviewCard, TopicFilter, WordTopic } from "@/entities/learning/review/review.types";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { formatDate, formatLanguage } from "@/shared/lib/format";
import { useIntervalText } from "../shared/useIntervalText";
import { WordReading } from "./WordReading";
import {
  DUE_COLUMN_WIDTH,
  INTERVAL_COLUMN_WIDTH,
  LAPSES_COLUMN_WIDTH,
  STATE_COLUMN_WIDTH,
  DECK_MIN_WIDTH,
  MEANING_MIN_WIDTH,
  SELECT_COLUMN_WIDTH,
  STATE_BADGES,
  WORD_COLUMNS,
  WORD_MIN_WIDTH,
  WORD_ROW_ID,
} from "./wordList.constants";

/** A table row: a plain object type, because Astryx's `Table` needs an index signature. */
export type WordRow = {
  id: string;
  surface: string;
  language: string;
  pronunciation: string[];
  meaning: string;
  topic: WordTopic | null;
  deck: string;
  state: ReviewCard["state"];
  due: string | null;
  intervalMs: number | null;
  lapses: number;
};

type Props = {
  rows: readonly WordRow[];
  selected: ReadonlySet<string>;
  /** The topic whose page this is, so a card opened here comes back to it. */
  topic: TopicFilter | "";
  onToggle: (id: string, checked: boolean) => void;
};

const NO_VALUE = "–";

export function wordRowOf(card: ReviewCard, deckTitle: string): WordRow {
  const scheduled = card.state !== REVIEW_STATES.NEW && card.state !== REVIEW_STATES.SUSPENDED;
  return {
    id: card.id,
    surface: card.surface,
    language: card.language,
    pronunciation: card.pronunciation,
    meaning: card.meaning,
    topic: card.topic,
    deck: deckTitle,
    state: card.state,
    due: scheduled ? effectiveDue(card) : null,
    intervalMs: scheduled ? card.scheduledDays * MS_PER_DAY : null,
    lapses: card.lapses,
  };
}

/** A table from the tablet width up, one block per card on a phone where seven columns cannot fit. */
export function WordRows({ rows, selected, topic, onToggle }: Props) {
  const t = useTranslations("learnerReview.wordList"),
    tTopics = useTranslations("learnerReview.topics.names"),
    tStates = useTranslations("learnerReview.states"),
    locale = useLocale() as Locale,
    intervalText = useIntervalText();
  const dueText = (row: WordRow) => (row.due ? formatDate(row.due, locale) : NO_VALUE);
  const intervalOf = (row: WordRow) => (row.intervalMs === null ? NO_VALUE : intervalText(row.intervalMs));
  const columns: TableColumn<WordRow>[] = [
    {
      key: WORD_COLUMNS.SELECT,
      header: "",
      width: pixel(SELECT_COLUMN_WIDTH),
      renderCell: (row) => (
        <CheckboxInput
          size="sm"
          isLabelHidden
          label={t("selectRow", { word: row.surface })}
          value={selected.has(row.id)}
          onChange={(checked) => onToggle(row.id, checked)}
        />
      ),
    },
    {
      key: WORD_COLUMNS.WORD,
      header: t("columns.word"),
      width: proportional(1, { minWidth: WORD_MIN_WIDTH }),
      renderCell: (row) => (
        <span className="block min-w-0">
          <Link
            href={LEARNING_ROUTES.reviewWord(row.id, topic)}
            lang={row.language}
            className="font-medium break-words text-fg-brand hover:underline"
          >
            {row.surface}
          </Link>
          <WordReading pronunciation={row.pronunciation} language={row.language} />
        </span>
      ),
    },
    {
      key: WORD_COLUMNS.MEANING,
      header: t("columns.meaning"),
      width: proportional(1, { minWidth: MEANING_MIN_WIDTH }),
      renderCell: (row) => (
        <span className="block min-w-0 break-words">
          {row.meaning}
          {row.topic && !topic ? (
            <span className="block text-xs text-fg-muted">{tTopics(row.topic)}</span>
          ) : null}
        </span>
      ),
    },
    {
      key: WORD_COLUMNS.DECK,
      header: t("columns.deck"),
      width: proportional(1, { minWidth: DECK_MIN_WIDTH }),
      renderCell: (row) => (
        <span className="block min-w-0 break-words">
          {row.deck}
          <span className="block text-xs text-fg-muted">{formatLanguage(row.language, locale)}</span>
        </span>
      ),
    },
    {
      key: WORD_COLUMNS.STATE,
      header: t("columns.state"),
      width: pixel(STATE_COLUMN_WIDTH),
      renderCell: (row) => <Badge variant={STATE_BADGES[row.state]} label={tStates(row.state)} />,
    },
    {
      key: WORD_COLUMNS.DUE,
      header: t("columns.due"),
      width: pixel(DUE_COLUMN_WIDTH),
      renderCell: (row) => <span className="whitespace-nowrap">{dueText(row)}</span>,
    },
    {
      key: WORD_COLUMNS.INTERVAL,
      header: t("columns.interval"),
      width: pixel(INTERVAL_COLUMN_WIDTH),
      renderCell: intervalOf,
    },
    { key: WORD_COLUMNS.LAPSES, header: t("columns.lapses"), width: pixel(LAPSES_COLUMN_WIDTH) },
  ];
  return (
    <>
      <ul aria-label={t("listLabel")} className="divide-y divide-border md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="flex min-w-0 items-start gap-3 py-3">
            <CheckboxInput
              size="sm"
              isLabelHidden
              label={t("selectRow", { word: row.surface })}
              value={selected.has(row.id)}
              onChange={(checked) => onToggle(row.id, checked)}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link
                href={LEARNING_ROUTES.reviewWord(row.id, topic)}
                className="font-medium break-words text-fg-brand hover:underline"
              >
                {row.surface}
              </Link>
              <WordReading pronunciation={row.pronunciation} language={row.language} />
              <p className="text-sm break-words text-fg-muted">{row.meaning}</p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
                <Badge variant={STATE_BADGES[row.state]} label={tStates(row.state)} />
                <span>{t("dueShort", { date: dueText(row) })}</span>
                <span>{t("intervalShort", { interval: intervalOf(row) })}</span>
                <span>{t("lapsesShort", { count: row.lapses })}</span>
              </p>
              <p className="text-xs text-fg-subtle">
                {row.topic && !topic ? `${tTopics(row.topic)} · ${row.deck}` : row.deck}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <span className="hidden md:block">
        <Table data={rows as WordRow[]} columns={columns} idKey={WORD_ROW_ID} hasHover />
      </span>
    </>
  );
}
