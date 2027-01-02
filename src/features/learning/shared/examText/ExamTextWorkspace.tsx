"use client";

import {
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Popover } from "@astryxdesign/core/Popover";
import { FormulaPalette } from "./FormulaPalette";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import {
  EXAM_BINARY_CONTENT,
  EXAM_IMAGE,
  EXAM_QUESTION_TYPES as Q,
  EXAM_UPLOAD,
} from "@/entities/learning/examText/examText.constants";
import { countExamImages, examImageTag } from "@/entities/learning/examText/examImage";
import { normalizeExamText } from "@/entities/learning/examText/examText.normalize";
import { EXAM_DRAFT_SCOPES, examDraftId, examPictures } from "@/entities/learning/examText/examPictures";
import { MEDIA_LIMITS } from "@/entities/media/media.constants";
import { IMAGE_FILE_ERRORS, shrinkImage } from "./examImageFile";
import {
  duplicateQuestion,
  insertText,
  moveQuestion,
  removeQuestion,
  replaceQuestion,
} from "@/entities/learning/examText/examText.edits";
import { EXAM_TEMPLATES, GAME_PROGRESS_SEED } from "@/entities/learning/examText/examText.fixtures";
import { examToFlashcards } from "@/entities/learning/examText/examText.flashcards";
import {
  GAME_XP,
  levelOf,
  quizItems,
  raceAnswers,
  checkBodyOf,
  verdictOf,
  type QuestionAnswer,
  reviewCard,
  type GameStats,
  type LeitnerCard,
} from "@/entities/learning/examText/examText.games";
import { useMe } from "@/entities/auth/auth.queries";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import type { ExamDraft, ExamQuestion } from "@/entities/learning/examText/examText.types";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import {
  ArrowLeft,
  CircleCheck,
  CircleHelp,
  FileText,
  LayoutTemplate,
  TriangleAlert,
  Upload,
  ImagePlus,
} from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import {
  EXAM_GAMES,
  EXAM_MODES,
  type ExamGame,
  type ExamMode,
  EXAM_PRESENTATION,
  FULL_TEMPLATE,
  QUESTION_ACTIONS,
  type QuestionAction,
} from "./examBuilder.constants";
import { ExamFlashcardDeck } from "./ExamFlashcardDeck";
import { ExamIssuesButton, useExamIssueText } from "./ExamIssues";
import { PRACTICE_RUN_MODES } from "@/entities/learning/selfStudy/selfStudy.constants";
import type { components } from "@/shared/api/generated/openapi";
import type { RaceResult } from "@/features/learning/shared/games/TimeAttackGame";
import { ExamGamesHub } from "./games/ExamGamesHub";
import { ExamQuestionCard } from "./ExamQuestionCard";
import { ExamTextEditor, type ExamEditorHandle } from "./ExamTextEditor";
import type { ExamText } from "./useExamText";
import { TrailName } from "@/shared/navigation/TrailName";

const PANES = { EXAM: "exam", TEXT: "text" } as const;
/** What each phone-width tab controls, for assistive technology. */
const PANE_IDS = { exam: "exam-pane-outline", text: "exam-pane-source" } as const;
type Pane = (typeof PANES)[keyof typeof PANES];
const TEMPLATE_ORDER = [Q.SINGLE, Q.MULTIPLE, Q.TRUE_FALSE, Q.FILL_BLANK, Q.ESSAY, FULL_TEMPLATE] as const;
const SYNTAX_ROWS = [
  "section",
  "question",
  "points",
  "choice",
  "statement",
  "answer",
  "essay",
  "explanation",
  "formula",
  "image",
] as const;
/** The exam pane's share of the width, in percent: wide enough for two columns of choices. */
const SPLIT = { DEFAULT: 55, MIN: 30, MAX: 70, STEP: 5 } as const;
/** Tailwind's `lg`: from here both panes show side by side, below it they are tabs. */
const SPLIT_VIEW_QUERY = "(min-width: 64rem)";
const ALL_GAMES: readonly ExamGame[] = Object.values(EXAM_GAMES);

const questionAt = (draft: ExamDraft, line: number | null) =>
  line === null ? undefined : draft.questions.find((item) => line >= item.startLine && line <= item.endLine);
const cardId = (question: ExamQuestion) => `exam-question-${question.key}`;

/** What a page around the workspace may ask of it. */
export type ExamWorkspaceHandle = {
  /** Opens a line of the text, switching to the editor first where needed. */
  reveal: (line: number) => void;
  /** The question the caret is in, where new questions go after. */
  activeQuestion: () => ExamQuestion | undefined;
  /** Opens the cards of only these questions, matched by prompt. */
  practise: (prompts: readonly string[]) => void;
};

/** One practice the learner finished, so the page can record when the set was last used and the best race. */
/** `key` is the parsed question's key, so the page can tell which saved question it was. */
export type ExamPractice = {
  mode: (typeof PRACTICE_RUN_MODES)[keyof typeof PRACTICE_RUN_MODES];
  answers: QuestionAnswer[];
};

type CheckBody = components["schemas"]["PracticeCheckRequest"];
type CheckView = components["schemas"]["PracticeCheckView"];

type ExamTextWorkspaceProps = {
  exam: ExamText;
  backHref: string;
  backLabel: string;
  /** The name the top bar trail shows for this page. */
  trailName: string;
  titlePlaceholder: string;
  /** Tools of the page's own, after the shared ones: a teacher's points, details and question bank. */
  tools?: ReactNode;
  /** The header's buttons on the right: save, cancel, continue. */
  actions: ReactNode;
  /** A replacement for a question of the same type; without it the swap button is off. */
  swapFor?: (question: ExamQuestion, used: ReadonlySet<string>) => ExamQuestion | undefined;
  games?: readonly ExamGame[];
  /** Experience, levels and quests; off for a student practising alone, who sets their own goals. */
  hasRewards?: boolean;
  /** Heads the games when there are no rewards: the student's own progress. */
  gamesLead?: ReactNode;
  /** Shown beside the games when there are no rewards. */
  gamesAside?: ReactNode;
  /** The best race kept from earlier visits, so the race has a record to beat. */
  bestScore?: number | null;
  /** Flashcards and games; off where the page keeps nothing they produce. */
  hasPractice?: boolean;
  /** Points per question; a student's own set is for practice, so it has none to show. */
  hasPoints?: boolean;
  onPractice?: (practice: ExamPractice) => void;
  /** The server's check of one question, by parsed key; the race is closed without it. */
  checkQuestion?: ((key: string) => (body: CheckBody, signal: AbortSignal) => Promise<CheckView>) | undefined;
  raceResult?: RaceResult | undefined;
  /** The mock exam mode's screen; the mode is offered only where the page can run one. */
  mockExam?: ReactNode;
  initialMode?: ExamMode;
  onModeChange?: (mode: ExamMode) => void;
  /** Whether the page refuses to save while any problem is left; the problem list says so. */
  issuesBlockSaving?: boolean;
  /** Which draft pasted pictures belong to, so saving it can discard the ones it did not use. */
  draftScope?: string;
  handleRef?: Ref<ExamWorkspaceHandle>;
  /** Dialogs of the page, rendered after the workspace. */
  children?: ReactNode;
};

/**
 * Writing an exam as text next to its live outline, then practising it as flashcards or games. A
 * teacher gives what they write to a class; a student keeps it to practise alone. The page around it
 * decides what saving means.
 */
export function ExamTextWorkspace({
  exam,
  backHref,
  backLabel,
  trailName,
  titlePlaceholder,
  tools,
  actions,
  swapFor,
  games = ALL_GAMES,
  hasRewards = true,
  gamesLead,
  gamesAside,
  bestScore,
  hasPoints = true,
  hasPractice = true,
  onPractice,
  checkQuestion,
  raceResult,
  mockExam,
  initialMode = EXAM_MODES.EDIT,
  onModeChange,
  issuesBlockSaving = false,
  draftScope = EXAM_DRAFT_SCOPES.SAMPLE,
  handleRef,
  children,
}: ExamTextWorkspaceProps) {
  const t = useTranslations("examBuilder");
  const feedback = useMutationFeedback<string>({
    success: (message) => message,
    errorMessage: (message) => (typeof message === "string" ? message : t("toasts.unreadable")),
  });
  const notify = (message: string) => feedback.onSuccess(message);
  const fail = (message: string) => feedback.onError(message);

  const { text, setText, setComposingText, title, setTitle, draft } = exam;
  const issueText = useExamIssueText();
  const [cursorLine, setCursorLine] = useState<number | null>(null);
  const [pane, setPane] = useState<Pane>(PANES.EXAM);
  const [mode, setMode] = useState<ExamMode>(initialMode);
  /** Questions a "practise these again" asked for; the deck shows only them until the mode changes. */
  const [focus, setFocus] = useState<string[] | null>(null);
  const [progress, setProgress] = useState<GameStats>({
    ...GAME_PROGRESS_SEED,
    best: bestScore ?? 0,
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
  const imageInput = useRef<HTMLInputElement>(null);
  const splitRef = useRef<HTMLDivElement>(null);

  const deck = useMemo(() => examToFlashcards(draft), [draft]);
  const items = useMemo(() => quizItems(draft), [draft]);
  const active = questionAt(draft, cursorLine);
  const issueLines = useMemo(() => new Set(draft.issues.map((issue) => issue.line)), [draft]);
  const usedPrompts = useMemo(() => new Set(draft.questions.map((question) => question.prompt)), [draft]);
  const cursorIssue = draft.issues.find(
    (issue) => cursorLine !== null && cursorLine >= issue.line && cursorLine <= issue.endLine,
  );
  const firstIssue = draft.issues[0];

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
    if (xp > 0 && hasRewards) {
      next.xp += xp;
      if (!progress.isActiveToday) next.streakDays += 1;
      next.isActiveToday = true;
    }
    setProgress(next);
    const level = levelOf(next.xp).level;
    if (level > levelOf(progress.xp).level) notify(t("games.progress.levelUp", { level }));
  };

  const practise = (prompts: readonly string[]) => {
    setFocus(prompts.length ? [...prompts] : null);
    setMode(EXAM_MODES.FLASHCARDS);
  };
  useImperativeHandle(handleRef, () => ({ reveal, activeQuestion: () => active, practise }));
  const focusCards = focus ? deck.cards.filter((card) => focus.includes(card.prompt)) : deck.cards;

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
      const swap = swapFor?.(question, usedPrompts);
      if (!swap) return notify(t("toasts.noSwap"));
      setText(
        replaceQuestion(text, {
          ...swap,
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
    if (!file.name.toLowerCase().endsWith(EXAM_UPLOAD.TEXT_EXTENSION)) return fail(t("toasts.docxLater"));
    if (file.size > EXAM_UPLOAD.MAX_BYTES) return fail(t("toasts.tooLarge"));
    try {
      const content = normalizeExamText(await file.text());
      if (!content.trim()) return fail(t("toasts.emptyFile"));
      if (EXAM_BINARY_CONTENT.test(content)) return fail(t("toasts.notText"));
      const next = text.trim() ? insertText(text, text.length, content) : content;
      setText(next);
      notify(t("toasts.uploaded", { count: parseExamText(content).questions.length, name: file.name }));
    } catch {
      fail(t("toasts.unreadable"));
    }
  };

  // A picture goes on a line of its own where the caret is, so it never splits a choice's letter.
  const addImage = async (file: File | undefined) => {
    if (!file) return;
    const shrunk = await shrinkImage(file);
    if (!shrunk.ok)
      return fail(
        t(
          shrunk.error === IMAGE_FILE_ERRORS.NOT_IMAGE
            ? "toasts.imageNotImage"
            : shrunk.error === IMAGE_FILE_ERRORS.TOO_LARGE
              ? "toasts.imageTooLarge"
              : "toasts.imageUnreadable",
        ),
      );
    const saved = await examPictures.save(examDraftId(draftScope), shrunk.image);
    if (!saved.ok) return fail(t("toasts.imageFull"));
    if (pane !== PANES.TEXT) setPane(PANES.TEXT);
    const caret = editor.current?.caret() ?? text.length;
    const atLineStart = caret === 0 || text[caret - 1] === "\n";
    const tag = examImageTag(saved.id, t("image.alt", { number: countExamImages(text) + 1 }));
    editor.current?.insertInline(`${atLineStart ? "" : "\n"}${tag}\n`);
    notify(t("toasts.imageAdded"));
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
      <TrailName name={trailName} />
      {/* The header names the exam in a field, which is no heading. */}
      <h1 className="sr-only">{trailName}</h1>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-3 py-3 md:px-4">
        <Button
          isIconOnly
          variant="ghost"
          size="sm"
          label={backLabel}
          icon={<Icon icon={ArrowLeft} size="sm" />}
          href={backHref}
        />
        <span className="min-w-0 flex-1 basis-56">
          <TextInput
            label={t("titleLabel")}
            isLabelHidden
            placeholder={titlePlaceholder}
            value={title}
            onChange={setTitle}
          />
        </span>
        {hasPractice ? (
          <SegmentedControl
            size="sm"
            label={t("modes.label")}
            value={mode}
            onChange={(value) => {
              const next =
                Object.values(EXAM_MODES).find((candidate) => candidate === value) ?? EXAM_MODES.EDIT;
              setFocus(null);
              setMode(next);
              onModeChange?.(next);
            }}
          >
            <SegmentedControlItem value={EXAM_MODES.EDIT} label={t("modes.edit")} />
            <SegmentedControlItem value={EXAM_MODES.FLASHCARDS} label={t("modes.flashcards")} />
            <SegmentedControlItem value={EXAM_MODES.GAMES} label={t("modes.games")} />
            {mockExam ? <SegmentedControlItem value={EXAM_MODES.MOCK} label={t("modes.mock")} /> : null}
          </SegmentedControl>
        ) : null}
        <span className="flex flex-wrap items-center gap-2">
          {draft.questions.length ? (
            <span className="hidden text-sm text-fg-muted tabular-nums sm:inline">
              {hasPoints
                ? t("stats", { questions: draft.questions.length, points: draft.totalPoints })
                : t("statsQuestions", { questions: draft.questions.length })}
            </span>
          ) : null}
          {draft.issues.length ? (
            <ExamIssuesButton draft={draft} isSaveBlocked={issuesBlockSaving} onReveal={reveal} />
          ) : draft.questions.length ? (
            <span className="flex items-center gap-1.5 px-1 text-sm text-success">
              <Icon icon={CircleCheck} size="sm" />
              {t("ready")}
            </span>
          ) : null}
          {actions}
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
      <input
        ref={imageInput}
        type="file"
        accept={EXAM_IMAGE.ACCEPT}
        className="hidden"
        onChange={(event) => {
          void addImage(event.target.files?.[0]);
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
                    label={t("toolbar.image")}
                    icon={<Icon icon={ImagePlus} size="sm" />}
                    tooltip={t("image.limit", {
                      size: MEDIA_LIMITS.MAX_MB,
                      count: MEDIA_LIMITS.MAX_PER_EXAM,
                    })}
                    onClick={() => imageInput.current?.click()}
                  />
                  <FormulaPalette
                    onInsert={(text, caretBack) => {
                      if (pane !== PANES.TEXT) setPane(PANES.TEXT);
                      editor.current?.insertInline(text, caretBack);
                    }}
                  />
                  {tools ? (
                    <>
                      {divider}
                      {tools}
                    </>
                  ) : null}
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
              <Tab value={PANES.EXAM} label={t("tabs.exam")} panelId={PANE_IDS.exam} />
              <Tab value={PANES.TEXT} label={t("tabs.text")} panelId={PANE_IDS.text} />
            </TabList>
          </div>

          <div
            ref={splitRef}
            // The split is dragged at runtime, so its share can only arrive as a custom property.
            style={{ "--exam-split": `${split}%` } as CSSProperties}
            className="flex min-h-0 flex-1"
          >
            <section
              id={PANE_IDS.exam}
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
                          {hasPoints
                            ? t("outline.sectionMeta", {
                                questions: section.questions.length,
                                points: section.points,
                              })
                            : t("outline.sectionQuestions", { questions: section.questions.length })}
                        </span>
                      </button>
                      {section.questions.map((question) => (
                        <ExamQuestionCard
                          key={question.key}
                          question={question}
                          hasPoints={hasPoints}
                          hasSwap={Boolean(swapFor)}
                          isActive={question.key === active?.key}
                          canMoveUp={
                            draft.questions[question.index - 1]?.sectionIndex === question.sectionIndex
                          }
                          canMoveDown={
                            draft.questions[question.index + 1]?.sectionIndex === question.sectionIndex
                          }
                          canSwap={Boolean(swapFor?.(question, usedPrompts))}
                          onChange={(next) => updateQuestion(question, next)}
                          onAction={(action) => act(question, action)}
                          onReveal={reveal}
                        />
                      ))}
                    </div>
                  ))
                ) : text.trim() ? (
                  <div className="flex min-h-full items-center justify-center py-10">
                    <EmptyState
                      icon={<Icon icon={TriangleAlert} size="lg" />}
                      title={t("outline.unreadTitle")}
                      description={
                        firstIssue
                          ? `${issueText.lines(firstIssue)}: ${issueText.problem(firstIssue)} ${t("outline.unreadExpected")}`
                          : t("outline.unreadExpected")
                      }
                      actions={
                        firstIssue ? (
                          <Button
                            variant="secondary"
                            label={t("outline.unreadGo", { line: firstIssue.line + 1 })}
                            onClick={() => reveal(firstIssue.line)}
                          />
                        ) : undefined
                      }
                    />
                  </div>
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
              id={PANE_IDS.text}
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
                onCompose={setComposingText}
                label={t("editor.label")}
                placeholder={t("editor.placeholder")}
                issueLines={issueLines}
                activeRange={active ? { start: active.startLine, end: active.endLine } : null}
                cursorLine={cursorLine}
                onCursorLine={onCursorLine}
                onImage={(file) => void addImage(file)}
              />
              <div className="flex h-9 shrink-0 items-center justify-between gap-3 border-t border-border px-3 text-xs text-fg-muted">
                <span className="tabular-nums">
                  {cursorLine !== null ? `${t("editor.cursor", { line: cursorLine + 1 })} · ` : null}
                  {t("editor.lines", { count: draft.lineCount })}
                </span>
                {cursorIssue ? (
                  <span className="flex min-w-0 items-center gap-1.5 text-danger">
                    <Icon icon={TriangleAlert} size="sm" className="shrink-0" />
                    <span className="truncate">{issueText.problem(cursorIssue)}</span>
                  </span>
                ) : null}
              </div>
            </section>
          </div>
        </>
      ) : mode === EXAM_MODES.MOCK ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 md:px-5">
          <div className="mx-auto w-full max-w-3xl">{mockExam}</div>
        </div>
      ) : mode === EXAM_MODES.FLASHCARDS ? (
        <ExamFlashcardDeck
          key={focus?.join("\n") ?? ""}
          cards={focusCards}
          skipped={deck.skipped}
          onBack={() => setMode(EXAM_MODES.EDIT)}
          onFix={() => {
            const issue = draft.issues[0];
            if (issue) reveal(issue.line);
            else setMode(EXAM_MODES.EDIT);
          }}
          onSave={(count) => notify(t("flashcards.saved", { count }))}
          onKnown={() => award(GAME_XP.CARD_KNOWN)}
          onRate={(key, isKnown) => {
            onPractice?.({ mode: PRACTICE_RUN_MODES.FLASHCARD, answers: [{ key, isKnown }] });
          }}
        />
      ) : (
        <ExamGamesHub
          items={items}
          cards={deck.cards}
          stats={{ ...progress, best: Math.max(progress.best, bestScore ?? 0, raceResult?.score ?? 0) }}
          playerName={me.data?.displayName ?? ""}
          schedule={schedule}
          today={today}
          games={games}
          hasRewards={hasRewards}
          lead={gamesLead}
          aside={gamesAside}
          checkRace={
            checkQuestion &&
            ((item) => {
              const send = checkQuestion(item.questionKey);
              return async (reply, signal) => verdictOf(item, await send(checkBodyOf(item, reply), signal));
            })
          }
          raceResult={raceResult}
          onTimeAttackDone={(replies, score) => {
            onPractice?.({ mode: PRACTICE_RUN_MODES.RACE, answers: raceAnswers(replies) });
            award(score, {
              // A recorded run takes its record from the server.
              best: raceResult ? progress.best : Math.max(progress.best, score),
              raceToday: Math.max(progress.raceToday, score),
              gamesPlayed: progress.gamesPlayed + 1,
            });
            if (hasRewards) notify(t("games.progress.earned", { xp: score }));
          }}
          onReview={(card, isKnown) => {
            onPractice?.({
              mode: PRACTICE_RUN_MODES.FLASHCARD,
              answers: [{ key: card.key, isKnown }],
            });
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

      {children}
    </div>
  );
}
