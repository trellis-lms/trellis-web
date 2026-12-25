import { POST_STATES } from "@/entities/classPosts/classPosts.constants";
import type { InstructorModel } from "../model/instructor.types";
import type { SampleClassPost } from "./classPosts.preview";

const CLASS_READING = "personal-class-reading";
const CLASS_FOUNDATIONS = "cohort-foundations";

const POSTS: readonly Omit<SampleClassPost, "id" | "version">[] = [
  {
    classId: CLASS_READING,
    title: "Lịch học và cách nộp bài của lớp",
    body: `Chào các bạn, đây là những điều cần nhớ của lớp mình:

- Lớp học tối thứ Ba và thứ Năm, 19:30 đến 21:00.
- Bài học video làm trước buổi học một ngày. Bạn nào chưa kịp thì nhắn cô.
- Nghe và chép chính tả nên dùng tai nghe, làm từng câu một, đừng xem phụ đề trước.
- Từ mới trong bài thì lưu lại ngay, hôm sau thẻ ôn sẽ hiện ở mục Ôn tập.

Tài liệu phát âm để nghe thêm: https://example.test/tai-lieu/phat-am`,
    state: POST_STATES.PUBLISHED,
    createdAt: "2026-11-18T12:00:00Z",
    publishedAt: "2026-11-18T12:00:00Z",
    editedAt: "2026-11-20T02:15:00Z",
    pinnedAt: "2026-11-18T12:05:00Z",
  },
  {
    classId: CLASS_READING,
    title: "Tối thứ Năm học muộn 30 phút",
    body: "Thứ Năm này lớp bắt đầu lúc 20:00 thay vì 19:30. Các bạn tranh thủ xem lại 5 câu chính của bài Sprite Fright trước khi vào học nhé.",
    state: POST_STATES.PUBLISHED,
    createdAt: "2026-12-02T03:40:00Z",
    publishedAt: "2026-12-02T03:40:00Z",
  },
  {
    classId: CLASS_READING,
    title: "Kết quả bài kiểm tra từ vựng",
    body: "Cô đã công bố điểm bài từ vựng của phim Sintel. Phần nhiều bạn sai là câu nghe từ “dragon” và “search”, buổi tới mình sẽ chữa kĩ hai câu này.",
    state: POST_STATES.PUBLISHED,
    createdAt: "2026-12-01T08:00:00Z",
    publishedAt: "2026-12-01T08:00:00Z",
  },
  {
    classId: CLASS_READING,
    title: "Phim cho tháng sau",
    body: "Lớp mình sẽ chọn phim cho tháng sau. Cô gợi ý ba phim ngắn dưới đây, các bạn xem thử rồi cho cô biết thích phim nào.",
    state: POST_STATES.DRAFT,
    createdAt: "2026-12-02T14:20:00Z",
  },
  {
    classId: CLASS_FOUNDATIONS,
    title: "Chào mừng các bạn vào lớp",
    body: "Bài đầu tiên đã có trong mục Bài được giao. Làm xong bạn xem lại những câu sai trong sổ lỗi của mình nhé.",
    state: POST_STATES.PUBLISHED,
    createdAt: "2026-11-25T09:00:00Z",
    publishedAt: "2026-11-25T09:00:00Z",
  },
];

/** What the sample teacher has posted so far, one draft included. */
export function addClassPostStory(model: InstructorModel): InstructorModel {
  return {
    ...model,
    classPosts: POSTS.map((post, index) => ({ ...post, id: `class-post-${index + 1}`, version: 1 })),
    classPostSequence: POSTS.length + 1,
  };
}
