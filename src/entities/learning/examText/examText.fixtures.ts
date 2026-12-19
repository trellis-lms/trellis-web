import { EXAM_QUESTION_TYPES as Q } from "./examText.constants";
import { parseExamText } from "./examText.parser";
import type { ExamBankEntry, ExamQuestionType } from "./examText.types";

/*
 * Sample exams and question-bank entries for the exam builder mock. There is no endpoint yet: when
 * the assessment contract gains an "import from text" command and the question bank a search
 * endpoint, an `examText.api.ts` / `examText.queries.ts` pair replaces this file. The content is
 * data, written in the language a teacher would use, and is not translated.
 */

export const EXAM_SAMPLE_FULL = `Phần 1: Trắc nghiệm 1 đáp án đúng
Câu 1. HTML là viết tắt của?
    *A. Hyper Text Markup Language   B. High Tech Modern Language
    C. Hyperlink Text Management Language   D. Home Tool Markup Language
Câu 2. Thẻ nào dùng để tạo liên kết trong HTML?
    A. <link>   *B. <a>   C. <href>   D. <url>
Câu 3. CSS dùng để làm gì?
    A. Xử lý dữ liệu   B. Tạo cấu trúc trang   *C. Trang trí giao diện   D. Lưu trữ dữ liệu
Câu 4. SQL là gì?
    A. Ngôn ngữ lập trình web   *B. Ngôn ngữ truy vấn cơ sở dữ liệu
    C. Ngôn ngữ thiết kế   D. Ngôn ngữ máy
Câu 5 [2]. Thẻ <img> dùng để làm gì?
    A. Tạo bảng   *B. Hiển thị ảnh   C. Tạo liên kết   D. Tạo form
Lời giải: <img> nhúng một ảnh vào trang; thuộc tính src chỉ đường dẫn ảnh.

Phần 2: Trắc nghiệm nhiều đáp án đúng
Câu 6. Các thẻ HTML hợp lệ là:
    *A. <div>   *B. <span>   C. <abc>   *D. <p>
Câu 7. Các thuộc tính của thẻ <img> gồm:
    *A. src   *B. alt   C. href   *D. width
Câu 8. Các loại JOIN trong SQL:
    *A. INNER JOIN   *B. LEFT JOIN   C. TOP JOIN   *D. RIGHT JOIN
Câu 9. Các ngôn ngữ lập trình web phổ biến:
    *A. JavaScript   *B. Python   C. HTML   D. CSS
Câu 10. Các thẻ tạo danh sách:
    *A. <ul>   *B. <ol>   *C. <li>   D. <dl>

Phần 3: Đúng / Sai
Câu 11. Về HTML
    *a) HTML là ngôn ngữ đánh dấu   b) HTML là ngôn ngữ lập trình
    *c) HTML dùng để tạo cấu trúc trang web   d) HTML dùng để xử lý logic
Câu 12. Về CSS
    *a) CSS dùng để trang trí giao diện   *b) CSS có thể thay đổi màu chữ
    c) CSS dùng để truy vấn dữ liệu   *d) CSS có thể thay đổi kích thước
Câu 13. Về SQL
    *a) SQL dùng để truy vấn dữ liệu   *b) SQL có thể thêm dữ liệu
    *c) SQL có thể xóa dữ liệu   d) SQL không thể cập nhật dữ liệu

Phần 4: Điền từ
Câu 14. Thẻ dùng để tạo tiêu đề lớn nhất là
Đáp án: <h1>
Lời giải: Có sáu cấp tiêu đề, từ <h1> (lớn nhất) đến <h6>.
Câu 15. Thuộc tính dùng để chỉ đường dẫn ảnh là
Đáp án: src
`;

export const EXAM_SAMPLE_GRAMMAR = `Part 1: Single choice
Question 1. She ___ to the library every Saturday.
    A. go   *B. goes   C. going   D. gone
Question 2. They have lived here ___ 2019.
    A. for   B. during   *C. since   D. while
Question 3. If it rains tomorrow, we ___ the picnic.
    A. cancel   *B. will cancel   C. cancelled   D. would cancelled
Question 4. Choose the correct sentence.
    A. He don't like tea.   *B. He doesn't like tea.   C. He not like tea.   D. He doesn't likes tea.

Part 2: Multiple choice
Question 5. Which words are articles?
    *A. a   *B. the   C. some   *D. an
Question 6. Which sentences are in the past tense?
    *A. I walked home.   B. I walk home.   *C. She was tired.   D. She is tired.

Part 3: True / False
Question 7. About the present perfect
    *a) It uses have or has plus a past participle   b) It always names the exact time
    *c) It can link the past to now   d) It cannot be used in questions

Part 4: Fill in the blank
Question 8. The past tense of the verb "go" is
Answer: went
Explanation: "Go" is irregular, so the past tense is not "goed".
`;

export const EXAM_TEMPLATES: Readonly<Record<ExamQuestionType | "full", string>> = {
  [Q.SINGLE]: `Câu 1. Nội dung câu hỏi?
    *A. Đáp án đúng   B. Đáp án sai
    C. Đáp án sai   D. Đáp án sai`,
  [Q.MULTIPLE]: `Câu 1. Chọn tất cả đáp án đúng:
    *A. Đáp án đúng   *B. Đáp án đúng
    C. Đáp án sai   D. Đáp án sai`,
  [Q.TRUE_FALSE]: `Câu 1. Xét các nhận định sau
    *a) Nhận định đúng   b) Nhận định sai
    *c) Nhận định đúng   d) Nhận định sai`,
  [Q.FILL_BLANK]: `Câu 1. Câu có chỗ trống cần điền là ...
Đáp án: từ cần điền
Lời giải: Giải thích ngắn cho học viên.`,
  full: EXAM_SAMPLE_FULL,
};

const BANK_SOURCE: readonly { id: string; subject: string; topic: string; text: string }[] = [
  {
    id: "bank-html-semantic",
    subject: "Web",
    topic: "HTML",
    text: `Câu 1. Thẻ nào là thẻ ngữ nghĩa trong HTML5?
    A. <div>   *B. <article>   C. <span>   D. <b>`,
  },
  {
    id: "bank-html-form",
    subject: "Web",
    topic: "HTML",
    text: `Câu 1. Thuộc tính nào bắt buộc người dùng nhập một trường trong form?
    A. checked   B. readonly   *C. required   D. disabled`,
  },
  {
    id: "bank-css-box",
    subject: "Web",
    topic: "CSS",
    text: `Câu 1. Những thuộc tính nào thuộc mô hình hộp (box model)?
    *A. margin   *B. padding   *C. border   D. color`,
  },
  {
    id: "bank-css-flex",
    subject: "Web",
    topic: "CSS",
    text: `Câu 1. Thuộc tính căn các phần tử theo trục chính của flexbox là
Đáp án: justify-content`,
  },
  {
    id: "bank-js-types",
    subject: "Web",
    topic: "JavaScript",
    text: `Câu 1. Về kiểu dữ liệu trong JavaScript
    *a) typeof null trả về "object"   b) NaN bằng chính nó
    *c) let có phạm vi khối   d) const không thể chứa object`,
  },
  {
    id: "bank-js-array",
    subject: "Web",
    topic: "JavaScript",
    text: `Câu 1. Phương thức nào trả về một mảng mới mà không sửa mảng gốc?
    A. push   B. splice   *C. map   D. sort`,
  },
  {
    id: "bank-sql-group",
    subject: "Cơ sở dữ liệu",
    topic: "SQL",
    text: `Câu 1. Mệnh đề dùng để lọc kết quả sau GROUP BY là
Đáp án: HAVING`,
  },
  {
    id: "bank-sql-key",
    subject: "Cơ sở dữ liệu",
    topic: "SQL",
    text: `Câu 1. Về khóa chính (PRIMARY KEY)
    *a) Không được chứa giá trị NULL   b) Một bảng có thể có nhiều khóa chính
    *c) Giá trị phải là duy nhất   d) Bắt buộc là kiểu số`,
  },
  {
    id: "bank-sql-join",
    subject: "Cơ sở dữ liệu",
    topic: "SQL",
    text: `Câu 1. JOIN nào trả về mọi dòng của bảng bên trái?
    A. INNER JOIN   *B. LEFT JOIN   C. CROSS JOIN   D. SELF JOIN`,
  },
  {
    id: "bank-git-branch",
    subject: "Công cụ",
    topic: "Git",
    text: `Câu 1. Lệnh nào tạo nhánh mới và chuyển sang nhánh đó?
    *A. git switch -c   B. git merge   C. git push   D. git log`,
  },
];

export const EXAM_BANK: readonly ExamBankEntry[] = BANK_SOURCE.flatMap((entry) => {
  const question = parseExamText(entry.text).questions[0];
  return question ? [{ id: entry.id, subject: entry.subject, topic: entry.topic, question }] : [];
});

/** Simulated classmates for the live class round: a name and how often they answer correctly. */
export const ARENA_PLAYERS: readonly { name: string; accuracy: number }[] = [
  { name: "Minh Anh", accuracy: 0.9 },
  { name: "Gia Bảo", accuracy: 0.75 },
  { name: "Thu Hà", accuracy: 0.85 },
  { name: "Quốc Huy", accuracy: 0.6 },
  { name: "Ngọc Lan", accuracy: 0.7 },
  { name: "Đức Tài", accuracy: 0.5 },
  { name: "Khánh Linh", accuracy: 0.8 },
  { name: "Hoàng Nam", accuracy: 0.65 },
];

/** Where the mock learner starts, so the progress bar is not empty on first sight. */
export const GAME_PROGRESS_SEED = { xp: 240, streakDays: 4 } as const;

/** The two exams the instructor story is built on: the same texts the builder's samples use. */
export const SAMPLE_EXAMS = {
  WEB: {
    key: "web-fundamentals",
    title: "Web fundamentals · HTML, CSS and SQL",
    subject: "Web",
    totalPoints: 100,
    text: EXAM_SAMPLE_FULL,
  },
  GRAMMAR: {
    key: "english-grammar",
    title: "English grammar · quick check",
    subject: "English",
    totalPoints: 40,
    text: EXAM_SAMPLE_GRAMMAR,
  },
} as const;
export type SampleExam = (typeof SAMPLE_EXAMS)[keyof typeof SAMPLE_EXAMS];
/** The sample behind a published exam, found by title: a saved exam keeps its questions, not its text. */
export const sampleExamByTitle = (title: string): SampleExam | undefined =>
  Object.values(SAMPLE_EXAMS).find((exam) => exam.title === title);
export const sampleExamByKey = (key: string | undefined): SampleExam | undefined =>
  Object.values(SAMPLE_EXAMS).find((exam) => exam.key === key);
