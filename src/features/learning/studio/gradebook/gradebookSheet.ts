import type { useTranslations } from "next-intl";
import { GRADEBOOK_STATUS } from "@/entities/instructor/gradebook/gradebook.constants";
import { gradebookFigures } from "@/entities/instructor/gradebook/gradebook.utils";
import type { GradebookFigures, GradebookRow } from "@/entities/instructor/gradebook/gradebook.types";
import type { Sheet, SheetCell, SheetLook } from "@/shared/lib/xlsx";

type Translate = ReturnType<typeof useTranslations<"gradebook">>;
type Head = { className: string; teacher: string; exportedAt: Date };

const cell = (value: SheetCell["value"], look: SheetLook): SheetCell => ({ value, look });
const fill = (count: number, look: SheetLook) => Array.from({ length: count }, () => cell(null, look));
const day = (iso: string) => (iso ? new Date(iso) : null);
/** Title, three lines of details, a gap, then the column names. */
const HEAD_ROWS = 6;
const EXAM_WIDTHS = [6, 28, 32, 16, 18, 10, 12, 14, 18];
const SCORE_OF_TEN_COLUMN = 7;
const CLASS_WIDTHS = [6, 28, 32];
const EXAM_COLUMN_WIDTH = 18;
const AVERAGE_WIDTH = 14;

/** The figures under the names, one line each; `figuresOf` says which rows a column counts. */
function footRows(
  t: Translate,
  columns: number,
  figuresOf: ReadonlyMap<number, readonly GradebookRow[]>,
): SheetCell[][] {
  const figures = new Map([...figuresOf].map(([column, rows]) => [column, gradebookFigures(rows)]));
  const line = (label: string, valueOf: (own: GradebookFigures) => number | string | null) =>
    Array.from({ length: columns }, (_, column) => {
      if (column === 1) return cell(label, "foot");
      const own = figures.get(column);
      return own ? cell(valueOf(own), "footNumber") : cell(null, "foot");
    });
  return [
    line(t("sheet.average"), (own) => own.average),
    line(t("sheet.highest"), (own) => own.highest),
    line(t("sheet.lowest"), (own) => own.lowest),
    line(t("sheet.handInRate"), (own) => t("sheet.rate", { handedIn: own.handedIn, total: own.rows })),
  ];
}

/** One assigned exam: a line per student. */
export function examSheet(t: Translate, rows: readonly GradebookRow[], head: Head): Sheet {
  const columns = EXAM_WIDTHS.length;
  const first = rows[0];
  const pair = (left: [string, SheetCell["value"]], right: [string, SheetCell["value"]]) => [
    cell(null, "plain"),
    cell(left[0], "label"),
    cell(left[1], "plain"),
    cell(right[0], "label"),
    right[1] instanceof Date ? cell(right[1], "detailDate") : cell(right[1], "plain"),
  ];
  return {
    name: first?.exam ?? t("sheet.name"),
    widths: EXAM_WIDTHS,
    frozenRows: HEAD_ROWS,
    merges: [{ row: 0, from: 0, to: columns - 1 }],
    rows: [
      [cell(t("sheet.examTitle"), "title"), ...fill(columns - 1, "title")],
      pair([t("columns.exam"), first?.exam ?? ""], [t("sheet.givenAt"), day(first?.givenAt ?? "")]),
      pair([t("columns.class"), head.className], [t("sheet.dueAt"), day(first?.dueAt ?? "")]),
      pair([t("sheet.teacher"), head.teacher], [t("sheet.exportedAt"), head.exportedAt]),
      [],
      [
        t("sheet.number"),
        t("columns.student"),
        t("sheet.email"),
        t("columns.status"),
        t("columns.handedInAt"),
        t("columns.score"),
        t("sheet.maximum"),
        t("sheet.scoreOfTen"),
        t("sheet.release"),
      ].map((label) => cell(label, "head")),
      ...rows.map((row, index) => {
        const waits = row.marking === GRADEBOOK_STATUS.TO_MARK ? cell(t("status.toMark"), "center") : null;
        return [
          cell(index + 1, "center"),
          cell(row.name, "text"),
          cell(row.email, "text"),
          cell(t(`status.${row.handIn}`), "center"),
          cell(row.handedInAt ? new Date(row.handedInAt) : null, "date"),
          waits ?? cell(row.score, "number"),
          cell(row.maximum, "number"),
          waits ?? cell(row.scoreOfTen, "number"),
          cell(
            row.marking === null
              ? null
              : row.marking === GRADEBOOK_STATUS.RELEASED || row.marking === GRADEBOOK_STATUS.CHANGED
                ? t(`status.${row.marking}`)
                : t("sheet.notReleased"),
            "center",
          ),
        ];
      }),
      ...footRows(t, columns, new Map([[SCORE_OF_TEN_COLUMN, rows]])),
    ],
  };
}

/** A whole class: a line per student, a column per exam, every score out of 10. */
export function classSheet(t: Translate, rows: readonly GradebookRow[], head: Head): Sheet {
  const exams = [...new Map(rows.map((row) => [row.roundId, row.exam])).entries()].toReversed();
  const students = [...new Set(rows.map((row) => row.studentKey))]
    .map((studentKey) => rows.filter((row) => row.studentKey === studentKey))
    .toSorted((a, b) => (a[0]?.name ?? "").localeCompare(b[0]?.name ?? ""));
  const columns = CLASS_WIDTHS.length + exams.length + 1;
  const scoreCell = (row: GradebookRow | undefined) => {
    if (!row) return cell(null, "center");
    if (row.handIn === GRADEBOOK_STATUS.NOT_HANDED_IN) return cell(t("status.notHandedIn"), "center");
    return row.scoreOfTen === null ? cell(t("status.toMark"), "center") : cell(row.scoreOfTen, "number");
  };
  const detail = (label: string, value: SheetCell) => [cell(null, "plain"), cell(label, "label"), value];
  return {
    name: head.className || t("sheet.name"),
    widths: [...CLASS_WIDTHS, ...exams.map(() => EXAM_COLUMN_WIDTH), AVERAGE_WIDTH],
    frozenRows: HEAD_ROWS,
    merges: [{ row: 0, from: 0, to: columns - 1 }],
    rows: [
      [cell(t("sheet.classTitle"), "title"), ...fill(columns - 1, "title")],
      detail(t("columns.class"), cell(head.className, "plain")),
      detail(t("sheet.teacher"), cell(head.teacher, "plain")),
      detail(t("sheet.exportedAt"), cell(head.exportedAt, "detailDate")),
      [cell(null, "plain"), cell(t("sheet.scaleNote"), "label")],
      [
        t("sheet.number"),
        t("columns.student"),
        t("sheet.email"),
        ...exams.map(([, exam]) => exam),
        t("sheet.studentAverage"),
      ].map((label) => cell(label, "head")),
      ...students.map((own, index) => [
        cell(index + 1, "center"),
        cell(own[0]?.name ?? "", "text"),
        cell(own[0]?.email ?? "", "text"),
        ...exams.map(([roundId]) => scoreCell(own.find((row) => row.roundId === roundId))),
        cell(gradebookFigures(own).average, "number"),
      ]),
      ...footRows(
        t,
        columns,
        new Map([
          ...exams.map(
            ([roundId], i) =>
              [CLASS_WIDTHS.length + i, rows.filter((row) => row.roundId === roundId)] as const,
          ),
          [columns - 1, rows] as const,
        ]),
      ),
    ],
  };
}
