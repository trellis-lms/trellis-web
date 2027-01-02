/** The ten questions of the film's set, in the editor's own format. */
export const TITLE = "Ôn thi Lịch sử Đảng & Việt Nam học";

const QUESTIONS = [
  [
    "Đảng Cộng sản Việt Nam được thành lập vào ngày nào?",
    ["19/5/1930", "3/2/1930", "2/9/1945", "7/5/1954"],
    1,
  ],
  [
    "Hội nghị thành lập Đảng năm 1930 diễn ra ở đâu?",
    ["Pác Bó", "Cửu Long (Hương Cảng, Trung Quốc)", "Tân Trào", "Quảng Châu"],
    1,
  ],
  ["Ai là Tổng Bí thư đầu tiên của Đảng?", ["Lê Hồng Phong", "Hà Huy Tập", "Trần Phú", "Nguyễn Văn Cừ"], 2],
  [
    "Cương lĩnh chính trị đầu tiên của Đảng do ai soạn thảo?",
    ["Nguyễn Ái Quốc", "Trần Phú", "Lê Duẩn", "Trường Chinh"],
    0,
  ],
  [
    "Đại hội VI của Đảng (1986) khởi xướng đường lối nào?",
    ["Hợp tác hoá", "Đổi mới", "Công nghiệp hoá nặng", "Kháng chiến toàn dân"],
    1,
  ],
  ["Cách mạng Tháng Tám thành công vào năm nào?", ["1930", "1941", "1945", "1954"], 2],
  ["Việt Nam có bao nhiêu dân tộc được công nhận chính thức?", ["48", "50", "54", "63"], 2],
  ["Đỉnh núi cao nhất Việt Nam là?", ["Bạch Mã", "Ngọc Linh", "Fansipan", "Tây Côn Lĩnh"], 2],
  ["Lý Thái Tổ dời đô về Thăng Long vào năm nào?", ["938", "1010", "1288", "1428"], 1],
  ["Vịnh Hạ Long thuộc tỉnh, thành nào?", ["Hải Phòng", "Quảng Ninh", "Thanh Hoá", "Ninh Bình"], 1],
];

/** The right answer of each question, by its prompt. */
export const ANSWERS = new Map(QUESTIONS.map(([prompt, choices, right]) => [prompt, choices[right]]));
/** One wrong answer of each question, by its prompt. */
export const WRONG = new Map(
  QUESTIONS.map(([prompt, choices, right]) => [prompt, choices[(right + 1) % choices.length]]),
);
export const PROMPTS = QUESTIONS.map(([prompt]) => prompt);

export const BLOCKS = QUESTIONS.map(([prompt, choices, right], i) =>
  [
    `Câu ${i + 1}. ${prompt}`,
    ...choices.map((choice, at) => `${at === right ? "*" : ""}${"ABCD"[at]}. ${choice}`),
  ].join("\n"),
);
