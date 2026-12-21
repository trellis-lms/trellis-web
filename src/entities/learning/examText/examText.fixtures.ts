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

export const EXAM_SAMPLE_MATH = `Phần 1: Trắc nghiệm 1 đáp án đúng
Câu 1. Nghiệm của phương trình 2x + 6 = 0 là
    A. x = 3   *B. x = -3   C. x = 6   D. x = -6
Câu 2. Phương trình nào là phương trình bậc nhất một ẩn?
    A. x² + 1 = 0   *B. 3x - 5 = 0   C. 1/x = 2   D. x³ = 8
Câu 3. Với x = 2, giá trị của biểu thức 3x - 4 là
    A. 10   B. 6   *C. 2   D. -2
Câu 4 [2]. Tập nghiệm của phương trình 5x = 0 là
    A. {5}   *B. {0}   C. rỗng   D. {1}
Lời giải: Chia hai vế cho 5 ta được x = 0.

Phần 2: Trắc nghiệm nhiều đáp án đúng
Câu 5. Những phương trình nào có nghiệm x = 1?
    *A. x + 2 = 3   *B. 2x = 2   C. x - 1 = 1   *D. 3x - 3 = 0
Câu 6. Những số nào là nghiệm của phương trình x² = 9?
    *A. 3   *B. -3   C. 9   D. 0

Phần 3: Đúng / Sai
Câu 7. Về phương trình bậc nhất ax + b = 0 (a khác 0)
    *a) Luôn có đúng một nghiệm   b) Có thể vô nghiệm
    *c) Nghiệm là x = -b/a   d) Có hai nghiệm phân biệt

Phần 4: Điền từ
Câu 8. Nghiệm của phương trình x - 7 = 0 là
Đáp án: 7
Lời giải: Chuyển -7 sang vế phải ta được x = 7.
Câu 9. Giá trị của 4x khi x = 5 là
Đáp án: 20
`;

export const EXAM_SAMPLE_VOCABULARY = `Part 1: Single choice
Question 1. The plane was delayed, so we waited at the ___ for two hours.
    A. harbour   *B. airport   C. platform   D. garage
Question 2. A ticket that lets you travel both ways is a ___ ticket.
    A. single   *B. return   C. empty   D. spare
Question 3. Which word means a place where you stay on holiday?
    A. luggage   B. passport   *C. accommodation   D. souvenir
Question 4. Please fasten your ___ before take-off.
    *A. seat belt   B. suitcase   C. map   D. ticket

Part 2: Multiple choice
Question 5. Which of these are means of transport?
    *A. ferry   *B. tram   C. suitcase   *D. coach
Question 6. Which words describe the weather?
    *A. foggy   B. crowded   *C. humid   *D. breezy

Part 3: True / False
Question 7. About the word "journey"
    *a) It is a noun   b) It means a short rest
    *c) It can mean a trip from one place to another   d) It is only a verb

Part 4: Fill in the blank
Question 8. A small gift you buy to remember a place is a
Answer: souvenir
Explanation: A souvenir reminds you of a place you visited.
Question 9. The document you show at border control is your
Answer: passport
`;

export const EXAM_SAMPLE_NETWORKS = `Phần 1: Trắc nghiệm 1 đáp án đúng
Câu 1. LAN là viết tắt của?
    *A. Local Area Network   B. Large Area Network
    C. Linked Access Node   D. Local Access Number
Câu 2. Thiết bị nào kết nối nhiều máy tính trong cùng mạng LAN?
    A. Loa   *B. Switch   C. Máy in   D. Bàn phím
Câu 3. Địa chỉ nào là địa chỉ IPv4 hợp lệ?
    A. 300.1.1.1   *B. 192.168.1.10   C. 12.34.56   D. abc.def.1.1
Câu 4 [2]. Giao thức nào dùng để duyệt web an toàn?
    A. HTTP   B. FTP   *C. HTTPS   D. SMTP
Lời giải: HTTPS là HTTP có mã hóa, nên dữ liệu không bị đọc giữa đường.

Phần 2: Trắc nghiệm nhiều đáp án đúng
Câu 5. Các thiết bị mạng thường gặp:
    *A. Router   *B. Switch   C. Webcam   *D. Modem
Câu 6. Các giao thức tầng ứng dụng:
    *A. HTTP   *B. DNS   C. Ethernet   *D. SMTP

Phần 3: Đúng / Sai
Câu 7. Về địa chỉ IP
    *a) Dùng để định danh thiết bị trong mạng   b) Mỗi thiết bị luôn có địa chỉ cố định suốt đời
    *c) IPv4 gồm bốn số từ 0 đến 255   d) IPv6 ngắn hơn IPv4

Phần 4: Điền từ
Câu 8. Dịch vụ chuyển tên miền thành địa chỉ IP là
Đáp án: DNS
Câu 9. Thiết bị phát Wi-Fi trong nhà thường gọi là
Đáp án: router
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
Lời giải: Giải thích ngắn cho học sinh.`,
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
  MATH: {
    key: "math-linear-equations",
    title: "Toán 9 · Phương trình bậc nhất",
    subject: "Toán",
    totalPoints: 100,
    text: EXAM_SAMPLE_MATH,
  },
  VOCABULARY: {
    key: "english-vocabulary-travel",
    title: "English vocabulary · Unit 5 travel",
    subject: "English",
    totalPoints: 50,
    text: EXAM_SAMPLE_VOCABULARY,
  },
  NETWORKS: {
    key: "it-networks-basics",
    title: "Tin học · Mạng máy tính cơ bản",
    subject: "Tin học",
    totalPoints: 100,
    text: EXAM_SAMPLE_NETWORKS,
  },
} as const;
export type SampleExam = (typeof SAMPLE_EXAMS)[keyof typeof SAMPLE_EXAMS];
/** The sample behind a published exam, found by title: a saved exam keeps its questions, not its text. */
export const sampleExamByTitle = (title: string): SampleExam | undefined =>
  Object.values(SAMPLE_EXAMS).find((exam) => exam.title === title);
export const sampleExamByKey = (key: string | undefined): SampleExam | undefined =>
  Object.values(SAMPLE_EXAMS).find((exam) => exam.key === key);
