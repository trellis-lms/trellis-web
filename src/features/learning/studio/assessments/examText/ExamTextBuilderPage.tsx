"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Popover } from "@astryxdesign/core/Popover";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import {
  EXAM_FORMULA_SNIPPET,
  EXAM_QUESTION_TYPES as Q,
  EXAM_UPLOAD,
} from "@/entities/learning/examText/examText.constants";
import {
  duplicateQuestion,
  insertQuestions,
  insertText,
  moveQuestion,
  removeQuestion,
  replaceQuestion,
  setQuestionPoints,
  splitPoints,
} from "@/entities/learning/examText/examText.edits";
import {
  EXAM_BANK,
  EXAM_TEMPLATES,
  GAME_PROGRESS_SEED,
} from "@/entities/learning/examText/examText.fixtures";
import { examToFlashcards } from "@/entities/learning/examText/examText.flashcards";
import {
  GAME_XP,
  levelOf,
  quizItems,
  reviewCard,
  type GameStats,
  type LeitnerCard,
} from "@/entities/learning/examText/examText.games";
import { useMe } from "@/entities/auth/auth.queries";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import type { ExamDraft, ExamInfo, ExamQuestion } from "@/entities/learning/examText/examText.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import {
  ArrowLeft,
  CircleCheck,
  CircleHelp,
  FileText,
  Info,
  LayoutTemplate,
  Library,
  Sigma,
  SlidersHorizontal,
  TriangleAlert,
  Upload,
} from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { ExamBankDialog } from "./ExamBankDialog";
import {
  EXAM_MODES,
  type ExamMode,
  EXAM_DIALOGS,
  EXAM_PRESENTATION,
  FULL_TEMPLATE,
  QUESTION_ACTIONS,
  type ExamDialog,
  type QuestionAction,
} from "./examBuilder.constants";
import { ExamFlashcardDeck } from "./ExamFlashcardDeck";
import { ExamGamesHub } from "./games/ExamGamesHub";
import { ExamQuestionCard } from "./ExamQuestionCard";
import { ExamInfoDialog, ExamPointsDialog } from "./ExamSettingsDialogs";
import { ExamSummaryDialog, type SavedExam } from "./ExamSummaryDialog";
import { ExamTextEditor, type ExamEditorHandle } from "./ExamTextEditor";
import { TrailName } from "@/shared/navigation/TrailName";

const PANES = { EXAM: "exam", TEXT: "text" } as const;
type Pane = (typeof PANES)[keyof typeof PANES];
const TEMPLATE_ORDER = [Q.SINGLE, Q.MULTIPLE, Q.TRUE_FALSE, Q.FILL_BLANK, FULL_TEMPLATE] as const;
const SYNTAX_ROWS = [
  "section",
  "question",
  "points",
  "choice",
  "statement",
  "answer",
  "explanation",
] as const;
/** The exam pane's share of the width, in percent: wide enough for two columns of choices. */
const SPLIT = { DEFAULT: 55, MIN: 30, MAX: 70, STEP: 5 } as const;
/** Tailwind's `lg`: from here both panes show side by side, below it they are tabs. */
const SPLIT_VIEW_QUERY = "(min-width: 64rem)";
const DEFAULT_INFO: ExamInfo = { durationMinutes: 45, attempts: 1, subject: "" };

const questionAt = (draft: ExamDraft, line: number | null) =>
  line === null ? undefined : draft.questions.find((item) => line >= item.startLine && line <= item.endLine);
const cardId = (question: ExamQuestion) => `exam-question-${question.key}`;

type ExamTextBuilderProps = {
  /** A sample exam to open instead of an empty page, so its review games are one click away. */
  initialExam?: { title: string; subject: string; text: string };
  /** The saved exam this text revises: saving then makes its next version instead of a new exam. */
  revising?: SavedExam;
};

export function ExamTextBuilderPage({ initialExam, revising }: ExamTextBuilderProps) {
  const t = useTranslations("examBuilder");
  const feedback = useMutationFeedback<string>({
    success: (message) => message,
    errorMessage: (message) => (typeof message === "string" ? message : t("toasts.unreadable")),
  });
  const notify = (message: string) => feedback.onSuccess(message);
  const fail = (message: string) => feedback.onError(message);

  const [text, setText] = useState(initialExam?.text ?? "");
  const [title, setTitle] = useState(initialExam?.title ?? "");
  const [info, setInfo] = useState<ExamInfo>(
    initialExam ? { ...DEFAULT_INFO, subject: initialExam.subject } : DEFAULT_INFO,
  );
  const [saved, setSaved] = useState<SavedExam | null>(revising ?? null);
  const draftId = useId();
  const [cursorLine, setCursorLine] = useState<number | null>(null);
  const [dialog, setDialog] = useState<ExamDialog | null>(null);
  const [pane, setPane] = useState<Pane>(PANES.EXAM);
  const [mode, setMode] = useState<ExamMode>(EXAM_MODES.EDIT);
  const [progress, setProgress] = useState<GameStats>({
    ...GAME_PROGRESS_SEED,
    best: 0,
    isActiveToday: false,
    reviewedToday: 0,
    raceToday: 0,
    arenasHosted: 0,
    gamesPlayed: 0,
  });
  const me = useMe();
  const [schedule, setSchedule] = useState<ReadonlyMap<string, LeitnerCard>>(new Map());
  const [today, setToday] = useState(0);
  const [split, setSplit] = useState<number>(SPLIT.DEFAULT);
  const [target, setTarget] = useState(1);
  const editor = useRef<ExamEditorHandle>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const splitRef = useRef<HTMLDivElement>(null);

  const draft = useMemo(() => parseExamText(text), [text]);
  const deck = useMemo(() => examToFlashcards(draft), [draft]);
  const items = useMemo(() => quizItems(draft), [draft]);
  const active = questionAt(draft, cursorLine);
  const issueLines = useMemo(() => new Set(draft.issues.map((issue) => issue.line)), [draft]);
  const usedPrompts = useMemo(() => new Set(draft.questions.map((question) => question.prompt)), [draft]);
  const cursorIssue = draft.issues.find((issue) => issue.line === cursorLine);

  const showCard = (question: ExamQuestion | undefined) =>
    question &&
    document.getElementById(cardId(question))?.scrollIntoView({ block: "nearest", behavior: "smooth" });

  const onCursorLine = (line: number) => {
    const next = questionAt(draft, line);
    if (next && next.key !== active?.key) showCard(next);
    setCursorLine(line);
  };

  /** Opens a line in the text; on a phone that means switching to the text pane first. */
  const reveal = (line: number) => {
    setDialog(null);
    if (mode !== EXAM_MODES.EDIT) {
      setMode(EXAM_MODES.EDIT);
      requestAnimationFrame(() => editor.current?.revealLine(line));
      return;
    }
    if (pane !== PANES.TEXT && !window.matchMedia(SPLIT_VIEW_QUERY).matches) {
      setPane(PANES.TEXT);
      requestAnimationFrame(() => editor.current?.revealLine(line));
    } else editor.current?.revealLine(line);
  };

  const goTo = (number: number) => {
    const question = draft.questions[number - 1];
    if (!question) return fail(t("toasts.notFound", { number }));
    showCard(question);
    reveal(question.startLine);
  };

  /** Experience for any review: the first one of the day also extends the streak. */
  const award = (xp: number, patch: Partial<GameStats> = {}) => {
    const next = { ...progress, ...patch };
    if (xp > 0) {
      next.xp += xp;
      if (!progress.isActiveToday) next.streakDays += 1;
      next.isActiveToday = true;
    }
    setProgress(next);
    const level = levelOf(next.xp).level;
    if (level > levelOf(progress.xp).level) notify(t("games.progress.levelUp", { level }));
  };

  const nextIssue = () => {
    const issue = draft.issues.find((item) => item.line > (cursorLine ?? -1)) ?? draft.issues[0];
    if (issue) reveal(issue.line);
  };

  const updateQuestion = (question: ExamQuestion, next: ExamQuestion) => {
    if (next.type === Q.MULTIPLE && next.choices.filter((choice) => choice.isCorrect).length < 2)
      notify(t("toasts.multipleNeedsTwo"));
    setText(replaceQuestion(text, next));
    setCursorLine(question.startLine);
  };

  const act = (question: ExamQuestion, action: QuestionAction) => {
    if (action === QUESTION_ACTIONS.DUPLICATE) {
      setText(duplicateQuestion(text, question));
      notify(t("toasts.duplicated"));
    } else if (action === QUESTION_ACTIONS.DELETE) {
      setText(removeQuestion(text, question));
      notify(t("toasts.deleted"));
    } else if (action === QUESTION_ACTIONS.MOVE_UP || action === QUESTION_ACTIONS.MOVE_DOWN)
      setText(moveQuestion(text, draft, question, action === QUESTION_ACTIONS.MOVE_UP ? -1 : 1));
    else {
      const swap = EXAM_BANK.find(
        (entry) => entry.question.type === question.type && !usedPrompts.has(entry.question.prompt),
      );
      if (!swap) return notify(t("toasts.noSwap"));
      setText(
        replaceQuestion(text, {
          ...swap.question,
          number: question.number,
          points: question.points,
          keywords: question.keywords,
          startLine: question.startLine,
          endLine: question.endLine,
        }),
      );
      notify(t("toasts.swapped"));
    }
  };

  const insertTemplate = (key: (typeof TEMPLATE_ORDER)[number]) => {
    const template = EXAM_TEMPLATES[key];
    if (!text.trim()) setText(template);
    else {
      // Never split a question: a template goes after the question the caret is in.
      const caret = editor.current?.caret() ?? text.length;
      const inside = questionAt(draft, text.slice(0, caret).split("\n").length - 1);
      const offset = inside
        ? text
            .split("\n")
            .slice(0, inside.endLine + 1)
            .join("\n").length
        : caret;
      setText(insertText(text, key === FULL_TEMPLATE ? text.length : offset, template));
    }
    notify(t(key === FULL_TEMPLATE ? "toasts.sample" : "toasts.template"));
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(EXAM_UPLOAD.TEXT_EXTENSION)) return notify(t("toasts.docxLater"));
    if (file.size > EXAM_UPLOAD.MAX_BYTES) return fail(t("toasts.tooLarge"));
    try {
      const content = await file.text();
      const next = text.trim() ? insertText(text, text.length, content) : content;
      setText(next);
      notify(t("toasts.uploaded", { count: parseExamText(content).questions.length, name: file.name }));
    } catch {
      fail(t("toasts.unreadable"));
    }
  };

  const resize = (clientX: number) => {
    const box = splitRef.current?.getBoundingClientRect();
    if (!box) return;
    setSplit(Math.min(SPLIT.MAX, Math.max(SPLIT.MIN, ((clientX - box.left) / box.width) * 100)));
  };
  const onSplitKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowLeft" ? -SPLIT.STEP : event.key === "ArrowRight" ? SPLIT.STEP : 0;
    if (!step) return;
    event.preventDefault();
    setSplit((value) => Math.min(SPLIT.MAX, Math.max(SPLIT.MIN, value + step)));
  };
  const onSplitMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) resize(event.clientX);
  };

  const divider = <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TrailName name={revising && initialExam ? initialExam.title : t("title")} />
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-3 py-3 md:px-4">
        <Button
          isIconOnly
          variant="ghost"
          size="sm"
          label={t("back")}
          icon={<Icon icon={ArrowLeft} size="sm" />}
          href={STUDIO_ROUTES.studioAssessments}
        />
        <span className="min-w-0 flex-1 basis-56">
          <TextInput
            label={t("titleLabel")}
            isLabelHidden
            placeholder={t("titlePlaceholder")}
            value={title}
            onChange={setTitle}
          />
        </span>
        <SegmentedControl
          size="sm"
          label={t("modes.label")}
          value={mode}
          onChange={(value) =>
            setMode(Object.values(EXAM_MODES).find((candidate) => candidate === value) ?? EXAM_MODES.EDIT)
          }
        >
          <SegmentedControlItem value={EXAM_MODES.EDIT} label={t("modes.edit")} />
          <SegmentedControlItem value={EXAM_MODES.FLASHCARDS} label={t("modes.flashcards")} />
          <SegmentedControlItem value={EXAM_MODES.GAMES} label={t("modes.games")} />
        </SegmentedControl>
        <span className="flex flex-wrap items-center gap-2">
          {draft.questions.length ? (
            <span className="hidden text-sm text-fg-muted tabular-nums sm:inline">
              {t("stats", { questions: draft.questions.length, points: draft.totalPoints })}
            </span>
          ) : null}
          {draft.issues.length ? (
            <Button
              size="sm"
              variant="secondary"
              label={t("issueCount", { count: draft.issues.length })}
              tooltip={t("issueNext")}
              icon={<Icon icon={TriangleAlert} size="sm" className="text-warning" />}
              onClick={nextIssue}
            />
          ) : draft.questions.length ? (
            <span className="flex items-center gap-1.5 px-1 text-sm text-success">
              <Icon icon={CircleCheck} size="sm" />
              {t("ready")}
            </span>
          ) : null}
          <Button variant="secondary" size="sm" label={t("cancel")} href={STUDIO_ROUTES.studioAssessments} />
          <Button
            variant="primary"
            size="sm"
            label={t("continue")}
            isDisabled={!draft.questions.length}
            onClick={() => setDialog(EXAM_DIALOGS.SUMMARY)}
          />
        </span>
      </header>

      <input
        ref={fileInput}
        type="file"
        accept={EXAM_UPLOAD.ACCEPT}
        className="hidden"
        onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {mode === EXAM_MODES.EDIT ? (
        <>
          <div className="scrollbar-none overflow-x-auto border-b border-border">
            <Toolbar
              label={t("toolbar.label")}
              size="sm"
              startContent={
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("toolbar.points")}
                    icon={<Icon icon={SlidersHorizontal} size="sm" />}
                    isDisabled={!draft.questions.length}
                    onClick={() => setDialog(EXAM_DIALOGS.POINTS)}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("toolbar.info")}
                    icon={<Icon icon={Info} size="sm" />}
                    onClick={() => setDialog(EXAM_DIALOGS.INFO)}
                  />
                  {divider}
                  <span className="w-24 shrink-0">
                    <NumberInput
                      label={t("toolbar.goTo")}
                      isLabelHidden
                      size="sm"
                      value={target}
                      onChange={(value) => setTarget(Math.max(1, Math.round(value)))}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") goTo(Number(event.currentTarget.value) || target);
                      }}
                    />
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    label={t("toolbar.go")}
                    isDisabled={!draft.questions.length}
                    onClick={() => goTo(target)}
                  />
                  {divider}
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("toolbar.upload")}
                    icon={<Icon icon={Upload} size="sm" />}
                    onClick={() => fileInput.current?.click()}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("toolbar.bank")}
                    icon={<Icon icon={Library} size="sm" />}
                    onClick={() => setDialog(EXAM_DIALOGS.BANK)}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("toolbar.formula")}
                    icon={<Icon icon={Sigma} size="sm" />}
                    onClick={() => {
                      if (pane !== PANES.TEXT) setPane(PANES.TEXT);
                      editor.current?.insertInline(
                        `${EXAM_FORMULA_SNIPPET.OPEN}${EXAM_FORMULA_SNIPPET.CLOSE}`,
                        EXAM_FORMULA_SNIPPET.CLOSE.length,
                      );
                      notify(t("toasts.formula"));
                    }}
                  />
                </>
              }
              endContent={
                <Popover
                  placement={EXAM_PRESENTATION.POPOVER_PLACEMENT}
                  alignment={EXAM_PRESENTATION.MENU_ALIGNMENT}
                  width={420}
                  label={t("syntax.title")}
                  content={
                    <div className="flex flex-col gap-3">
                      <span className="text-sm font-semibold text-fg">{t("syntax.title")}</span>
                      <span className="text-sm text-fg-muted">{t("syntax.intro")}</span>
                      <dl className="flex flex-col divide-y divide-border">
                        {SYNTAX_ROWS.map((row) => (
                          <div key={row} className="flex flex-col gap-0.5 py-2">
                            <dt className="font-mono text-sm break-words text-fg-brand">
                              {t(`syntax.${row}Code`)}
                            </dt>
                            <dd className="text-xs text-fg-muted">{t(`syntax.${row}Text`)}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  }
                >
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("toolbar.syntax")}
                    icon={<Icon icon={CircleHelp} size="sm" />}
                  />
                </Popover>
              }
            />
          </div>

          <div className="border-b border-border px-3 py-2 lg:hidden">
            <TabList
              value={pane}
              onChange={(value) => setPane(value === PANES.TEXT ? PANES.TEXT : PANES.EXAM)}
              size="sm"
              layout={EXAM_PRESENTATION.FILL}
              role="tablist"
            >
              <Tab value={PANES.EXAM} label={t("tabs.exam")} />
              <Tab value={PANES.TEXT} label={t("tabs.text")} />
            </TabList>
          </div>

          <div
            ref={splitRef}
            // The split is dragged at runtime, so its share can only arrive as a custom property.
            style={{ "--exam-split": `${split}%` } as CSSProperties}
            className="flex min-h-0 flex-1"
          >
            <section
              aria-label={t("outline.label")}
              className={cn(
                "min-h-0 min-w-0 flex-1 flex-col bg-surface-sunken lg:flex lg:flex-none lg:basis-(--exam-split)",
                pane === PANES.EXAM ? "flex" : "hidden",
              )}
            >
              <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-10 md:px-5">
                {draft.questions.length ? (
                  draft.sections.map((section) => (
                    <div key={section.index} className="flex flex-col gap-3">
                      <button
                        type="button"
                        onClick={() => section.line !== null && reveal(section.line)}
                        className="sticky top-0 z-sticky -mx-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 bg-surface-sunken px-3 pt-5 pb-2 text-left md:-mx-5 md:px-5"
                      >
                        <span className="min-w-0 text-base font-semibold break-words text-fg">
                          {section.title ?? t("outline.untitledSection")}
                        </span>
                        <span className="text-sm text-fg-muted tabular-nums">
                          {t("outline.sectionMeta", {
                            questions: section.questions.length,
                            points: section.points,
                          })}
                        </span>
                      </button>
                      {section.questions.map((question) => (
                        <ExamQuestionCard
                          key={question.key}
                          question={question}
                          isActive={question.key === active?.key}
                          canMoveUp={
                            draft.questions[question.index - 1]?.sectionIndex === question.sectionIndex
                          }
                          canMoveDown={
                            draft.questions[question.index + 1]?.sectionIndex === question.sectionIndex
                          }
                          canSwap={EXAM_BANK.some(
                            (entry) =>
                              entry.question.type === question.type &&
                              !usedPrompts.has(entry.question.prompt),
                          )}
                          onChange={(next) => updateQuestion(question, next)}
                          onAction={(action) => act(question, action)}
                          onReveal={reveal}
                        />
                      ))}
                    </div>
                  ))
                ) : (
                  <div className="flex min-h-full items-center justify-center py-10">
                    <EmptyState
                      icon={<Icon icon={FileText} size="lg" />}
                      title={t("outline.emptyTitle")}
                      description={t("outline.emptyDescription")}
                      actions={
                        <>
                          <Button
                            variant="primary"
                            label={t("outline.sample")}
                            onClick={() => insertTemplate(FULL_TEMPLATE)}
                          />
                          <Button
                            variant="secondary"
                            label={t("outline.upload")}
                            icon={<Icon icon={Upload} size="sm" />}
                            onClick={() => fileInput.current?.click()}
                          />
                        </>
                      }
                    />
                  </div>
                )}
              </div>
            </section>

            <div
              role="separator"
              aria-orientation="vertical"
              aria-label={t("split")}
              aria-valuemin={SPLIT.MIN}
              aria-valuemax={SPLIT.MAX}
              aria-valuenow={Math.round(split)}
              tabIndex={0}
              onKeyDown={onSplitKey}
              onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
              onPointerMove={onSplitMove}
              className="group hidden w-2 shrink-0 cursor-col-resize touch-none justify-center outline-none lg:flex"
            >
              <span className="h-full w-px bg-border transition-colors duration-fast group-hover:w-0.5 group-hover:bg-brand group-focus-visible:w-0.5 group-focus-visible:bg-brand" />
            </div>

            <section
              aria-label={t("editor.label")}
              className={cn(
                "min-h-0 min-w-0 flex-1 flex-col lg:flex",
                pane === PANES.TEXT ? "flex" : "hidden",
              )}
            >
              <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-3">
                <span className="text-sm font-semibold text-fg">{t("editor.title")}</span>
                <DropdownMenu
                  button={{
                    label: t("editor.templates"),
                    size: EXAM_PRESENTATION.MENU_SIZE,
                    variant: EXAM_PRESENTATION.MENU_VARIANT,
                    icon: <Icon icon={LayoutTemplate} size="sm" />,
                  }}
                  alignment={EXAM_PRESENTATION.MENU_ALIGNMENT}
                  items={TEMPLATE_ORDER.map((key) => ({
                    label: t(`templates.${key}`),
                    onClick: () => insertTemplate(key),
                  }))}
                />
              </div>
              <ExamTextEditor
                ref={editor}
                value={text}
                onChange={setText}
                label={t("editor.label")}
                placeholder={t("editor.placeholder")}
                issueLines={issueLines}
                activeRange={active ? { start: active.startLine, end: active.endLine } : null}
                cursorLine={cursorLine}
                onCursorLine={onCursorLine}
              />
              <div className="flex h-9 shrink-0 items-center justify-between gap-3 border-t border-border px-3 text-xs text-fg-muted">
                <span className="tabular-nums">
                  {cursorLine !== null ? `${t("editor.cursor", { line: cursorLine + 1 })} · ` : null}
                  {t("editor.lines", { count: draft.lineCount })}
                </span>
                {cursorIssue ? (
                  <span className="flex min-w-0 items-center gap-1.5 text-danger">
                    <Icon icon={TriangleAlert} size="sm" className="shrink-0" />
                    <span className="truncate">{t(`issues.${cursorIssue.code}`)}</span>
                  </span>
                ) : null}
              </div>
            </section>
          </div>
        </>
      ) : mode === EXAM_MODES.FLASHCARDS ? (
        <ExamFlashcardDeck
          cards={deck.cards}
          skipped={deck.skipped}
          onBack={() => setMode(EXAM_MODES.EDIT)}
          onFix={() => {
            const issue = draft.issues[0];
            if (issue) reveal(issue.line);
            else setMode(EXAM_MODES.EDIT);
          }}
          onSave={(count) => notify(t("flashcards.saved", { count }))}
          onKnown={() => award(GAME_XP.CARD_KNOWN)}
        />
      ) : (
        <ExamGamesHub
          items={items}
          cards={deck.cards}
          stats={progress}
          playerName={me.data?.displayName ?? ""}
          schedule={schedule}
          today={today}
          onTimeAttackDone={(score) => {
            award(score, {
              best: Math.max(progress.best, score),
              raceToday: Math.max(progress.raceToday, score),
              gamesPlayed: progress.gamesPlayed + 1,
            });
            notify(t("games.progress.earned", { xp: score }));
          }}
          onReview={(card, isKnown) => {
            setSchedule(new Map(schedule).set(card.key, reviewCard(card, isKnown, today)));
            award(isKnown ? GAME_XP.CARD_KNOWN : 0, {
              reviewedToday: progress.reviewedToday + 1,
              gamesPlayed: progress.gamesPlayed + 1,
            });
          }}
          onNextDay={() => {
            setToday(today + 1);
            setProgress({ ...progress, isActiveToday: false, reviewedToday: 0, raceToday: 0 });
          }}
          onArenaDone={() => {
            award(GAME_XP.HOST_ROUND, {
              arenasHosted: progress.arenasHosted + 1,
              gamesPlayed: progress.gamesPlayed + 1,
            });
            notify(t("games.progress.earned", { xp: GAME_XP.HOST_ROUND }));
          }}
        />
      )}

      {dialog === EXAM_DIALOGS.POINTS ? (
        <ExamPointsDialog
          draft={draft}
          onClose={() => setDialog(null)}
          onApply={(total, mode) => {
            setText(setQuestionPoints(text, draft, splitPoints(draft, total, mode)));
            setDialog(null);
            notify(t("pointsDialog.done", { total, count: draft.questions.length }));
          }}
        />
      ) : null}
      {dialog === EXAM_DIALOGS.INFO ? (
        <ExamInfoDialog
          info={info}
          onClose={() => setDialog(null)}
          onSave={(next) => {
            setInfo(next);
            setDialog(null);
            notify(t("infoDialog.saved"));
          }}
        />
      ) : null}
      {dialog === EXAM_DIALOGS.BANK ? (
        <ExamBankDialog
          usedPrompts={usedPrompts}
          onClose={() => setDialog(null)}
          onInsert={(entries) => {
            setText(
              insertQuestions(
                text,
                entries.map((entry) => entry.question),
                active ?? draft.questions.at(-1) ?? null,
              ),
            );
            setDialog(null);
            notify(t("bankDialog.inserted", { count: entries.length }));
          }}
        />
      ) : null}
      {dialog === EXAM_DIALOGS.SUMMARY ? (
        <ExamSummaryDialog
          title={title || t("titlePlaceholder")}
          draft={draft}
          info={info}
          draftId={draftId}
          saved={saved}
          onReveal={reveal}
          onClose={() => setDialog(null)}
          onSaved={(next, message) => {
            setSaved(next);
            setDialog(null);
            notify(message);
          }}
        />
      ) : null}
    </div>
  );
}
