/**
 * A small `.xlsx` writer for one sheet: text, numbers and dates with a handful of looks. Text is
 * always stored as text, so a name that starts with "=" is never read as a formula.
 */
export const SHEET_LOOKS = [
  "plain",
  "title",
  "label",
  "head",
  "text",
  "center",
  "number",
  "date",
  "foot",
  "footNumber",
  "detailDate",
] as const;
export type SheetLook = (typeof SHEET_LOOKS)[number];
export type SheetCell = { value: string | number | Date | null; look: SheetLook };
export type Sheet = {
  name: string;
  widths: readonly number[];
  rows: readonly (readonly SheetCell[])[];
  /** Cells merged across a row, as zero-based positions. */
  merges: readonly { row: number; from: number; to: number }[];
  /** Rows kept in view while scrolling. */
  frozenRows: number;
};

export const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const SHEET_NAME_MAX = 31;
const LETTERS = 26;
const CHAR_A = 65;
const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;
/** Days between Excel's day zero and 1970-01-01. */
const EXCEL_EPOCH_DAYS = 25_569;
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE_NS = "http://schemas.openxmlformats.org/package/2006";
const PART_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

const escapeXml = (text: string) =>
  text
    // Control characters are not allowed in XML at all.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function columnName(index: number): string {
  const rest = Math.floor(index / LETTERS);
  return (rest ? columnName(rest - 1) : "") + String.fromCharCode(CHAR_A + (index % LETTERS));
}

function cellXml({ value, look }: SheetCell, row: number, column: number): string {
  const at = `r="${columnName(column)}${row + 1}" s="${SHEET_LOOKS.indexOf(look)}"`;
  if (value === null) return `<c ${at}/>`;
  if (typeof value === "number") return `<c ${at}><v>${value}</v></c>`;
  if (value instanceof Date) {
    const local = value.getTime() - value.getTimezoneOffset() * MS_PER_MINUTE;
    return `<c ${at}><v>${local / MS_PER_DAY + EXCEL_EPOCH_DAYS}</v></c>`;
  }
  return `<c ${at} t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function sheetXml(sheet: Sheet): string {
  const columns = sheet.widths
    .map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`)
    .join("");
  const rows = sheet.rows
    .map(
      (cells, row) => `<row r="${row + 1}">${cells.map((cell, i) => cellXml(cell, row, i)).join("")}</row>`,
    )
    .join("");
  const merges = sheet.merges
    .map(
      ({ row, from, to }) => `<mergeCell ref="${columnName(from)}${row + 1}:${columnName(to)}${row + 1}"/>`,
    )
    .join("");
  return `${XML}<worksheet xmlns="${MAIN_NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="${sheet.frozenRows}" topLeftCell="A${sheet.frozenRows + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${columns}</cols><sheetData>${rows}</sheetData>${
    merges ? `<mergeCells count="${sheet.merges.length}">${merges}</mergeCells>` : ""
  }<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}

const xf = (font: number, fill: number, border: number, format: number, align: string) =>
  `<xf numFmtId="${format}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" ${align}/></xf>`;
const LINE = ["left", "right", "top", "bottom"]
  .map((side) => `<${side} style="thin"><color rgb="FFBFC5CE"/></${side}>`)
  .join("");
/** One `xf` per entry of `SHEET_LOOKS`, in the same order. */
const STYLES = `${XML}<styleSheet xmlns="${MAIN_NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy hh:mm"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF5B6472"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EBF8"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF4F5F7"/></patternFill></fill></fills><borders count="2"><border/><border>${LINE}</border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="${SHEET_LOOKS.length}">${[
  xf(0, 0, 0, 0, 'horizontal="left"'),
  xf(1, 0, 0, 0, 'horizontal="center"'),
  xf(3, 0, 0, 0, 'horizontal="left"'),
  xf(2, 2, 1, 0, 'horizontal="center" wrapText="1"'),
  xf(0, 0, 1, 0, 'horizontal="left"'),
  xf(0, 0, 1, 0, 'horizontal="center"'),
  xf(0, 0, 1, 0, 'horizontal="right"'),
  xf(0, 0, 1, 164, 'horizontal="center"'),
  xf(2, 3, 1, 0, 'horizontal="left"'),
  xf(2, 3, 1, 0, 'horizontal="right"'),
  xf(0, 0, 0, 164, 'horizontal="left"'),
].join("")}</cellXfs></styleSheet>`;

const sheetName = (name: string) =>
  name
    .replace(/[\\/?*[\]:]/g, " ")
    .slice(0, SHEET_NAME_MAX)
    .trim();

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc32 = (bytes: Uint8Array) =>
  (bytes.reduce((crc, byte) => (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8), 0xffffffff) ^
    0xffffffff) >>>
  0;

const le = (value: number, size: number) =>
  Array.from({ length: size }, (_, i) => Math.floor(value / 256 ** i) % 256);
/** 1980-01-01, the earliest date the format can hold: the same data always gives the same file. */
const ZIP_DATE = 0x21;
const ZIP_VERSION = 20;

/** A zip without compression: a class list is a few kilobytes. */
function zip(files: readonly (readonly [string, string])[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  for (const [path, content] of files) {
    const name = encoder.encode(path);
    const data = encoder.encode(content);
    const shared = [
      ...le(ZIP_VERSION, 2),
      ...le(0, 4),
      ...le(0, 2),
      ...le(ZIP_DATE, 2),
      ...le(crc32(data), 4),
      ...le(data.length, 4),
      ...le(data.length, 4),
      ...le(name.length, 2),
      ...le(0, 2),
    ];
    const header = Uint8Array.from([...le(0x04034b50, 4), ...shared, ...name]);
    directory.push(
      Uint8Array.from([
        ...le(0x02014b50, 4),
        ...le(ZIP_VERSION, 2),
        ...shared,
        ...le(0, 10),
        ...le(offset, 4),
        ...name,
      ]),
    );
    parts.push(header, data);
    offset += header.length + data.length;
  }
  const size = directory.reduce((sum, entry) => sum + entry.length, 0);
  const end = Uint8Array.from([
    ...le(0x06054b50, 4),
    ...le(0, 4),
    ...le(files.length, 2),
    ...le(files.length, 2),
    ...le(size, 4),
    ...le(offset, 4),
    ...le(0, 2),
  ]);
  const all = [...parts, ...directory, end];
  const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of all) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

export function writeXlsx(sheet: Sheet): Uint8Array<ArrayBuffer> {
  return zip([
    [
      "[Content_Types].xml",
      `${XML}<Types xmlns="${PACKAGE_NS}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${PART_TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${PART_TYPE}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${PART_TYPE}.styles+xml"/></Types>`,
    ],
    [
      "_rels/.rels",
      `${XML}<Relationships xmlns="${PACKAGE_NS}/relationships"><Relationship Id="rId1" Type="${REL_NS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      "xl/workbook.xml",
      `${XML}<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}"><sheets><sheet name="${escapeXml(sheetName(sheet.name))}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `${XML}<Relationships xmlns="${PACKAGE_NS}/relationships"><Relationship Id="rId1" Type="${REL_NS}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL_NS}/styles" Target="styles.xml"/></Relationships>`,
    ],
    ["xl/styles.xml", STYLES],
    ["xl/worksheets/sheet1.xml", sheetXml(sheet)],
  ]);
}
