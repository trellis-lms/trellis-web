import {
  NOTIFICATION_AUDIENCES,
  NOTIFICATION_SEVERITIES,
  NOTIFICATION_STATUSES,
} from "@/entities/notification/notification.constants";
import type { NotificationView } from "@/shared/api/generated/model/notificationView";

/**
 * A notification as the backend stores it: the generated REST view plus its author, which is server state
 * and never crosses the wire, and its publication count (the `notification_stats` read model).
 */
export type StoredNotification = NotificationView & { authorId: string; publishCount: number };

const SAMPLE_TOPICS = [
  "Scheduled maintenance window",
  "New study materials available",
  "Holiday timetable",
  "Updated terms of use",
  "Mobile app release",
  "Exam registration opens",
  "Library hours extended",
  "Password policy change",
  "Community event this weekend",
  "Survey: help us improve",
  "Service restored",
  "Course catalogue refreshed",
] as const;

// The product has no "urgent" level for a single teacher's notices; the contract still allows it.
const SEVERITY_CYCLE = [
  NOTIFICATION_SEVERITIES.INFO,
  NOTIFICATION_SEVERITIES.INFO,
  NOTIFICATION_SEVERITIES.WARNING,
];
const DAY_MS = 24 * 3600 * 1000;
/** Fixed origin so the seed is the same on every load. */
const SEED_EPOCH = Date.UTC(2026, 10, 1, 9, 0, 0);
/** Valid reference codes (Crockford base32: S, E, D, T, A, F are all in the alphabet). */
const SEED_CODE_PREFIX = "NT-SEED-0000-";
const SEED_AUTHOR = "u-admin";

const isoDaysBefore = (days: number) => new Date(SEED_EPOCH - days * DAY_MS).toISOString();
const isoDaysAfter = (days: number) => new Date(SEED_EPOCH + days * DAY_MS).toISOString();
const EXTRA_CODE_PREFIX = "NT-SEED-EXTR-";

/**
 * The notices the teaching sample would produce: published ones for everyone, and the drafts and
 * archived ones only a manager sees, so the admin list has every status and audience.
 */
type ExtraNotice = {
  title: string;
  body: string;
  severity: StoredNotification["severity"];
  audience: StoredNotification["audience"];
  status: StoredNotification["status"];
  /** Days after the seed epoch the notice was written. */
  writtenOnDay: number;
  publishCount: number;
};
const EXTRA_NOTICES: readonly ExtraNotice[] = [
  {
    title: "Kết quả đề thi giữa kỳ đã được công bố",
    body: "Học sinh có thể xem điểm và nhận xét của giáo viên trong mục Kết quả.",
    severity: NOTIFICATION_SEVERITIES.INFO,
    audience: NOTIFICATION_AUDIENCES.ALL,
    status: NOTIFICATION_STATUSES.PUBLISHED,
    writtenOnDay: 31,
    publishCount: 3,
  },
  {
    title: "Lịch nghỉ cuối năm",
    body: "Trung tâm nghỉ từ 31/12 đến hết 02/01. Các lần giao đề đang mở vẫn nhận bài như bình thường.",
    severity: NOTIFICATION_SEVERITIES.WARNING,
    audience: NOTIFICATION_AUDIENCES.ALL,
    status: NOTIFICATION_STATUSES.PUBLISHED,
    writtenOnDay: 35,
    publishCount: 2,
  },
  {
    title: "Bảo trì hệ thống tối chủ nhật",
    body: "Hệ thống tạm dừng từ 22:00 đến 23:00. Bài làm đang dở được lưu tự động.",
    severity: NOTIFICATION_SEVERITIES.WARNING,
    audience: NOTIFICATION_AUDIENCES.ALL,
    status: NOTIFICATION_STATUSES.PUBLISHED,
    writtenOnDay: 37,
    publishCount: 1,
  },
  {
    title: "Họp giáo viên đầu học kỳ 2",
    body: "Dành cho nhân sự: họp lúc 14:00 thứ Sáu, phòng họp trực tuyến.",
    severity: NOTIFICATION_SEVERITIES.INFO,
    audience: NOTIFICATION_AUDIENCES.STAFF,
    status: NOTIFICATION_STATUSES.PUBLISHED,
    writtenOnDay: 38,
    publishCount: 1,
  },
  {
    title: "Giới thiệu bài học video mới",
    body: "Giáo viên có thể biến video YouTube thành bài học và giao cho lớp.",
    severity: NOTIFICATION_SEVERITIES.INFO,
    audience: NOTIFICATION_AUDIENCES.ALL,
    status: NOTIFICATION_STATUSES.DRAFT,
    writtenOnDay: 39,
    publishCount: 0,
  },
  {
    title: "Khảo sát mức độ hài lòng học kỳ 1",
    body: "Bản nháp: câu hỏi khảo sát đang chờ duyệt trước khi gửi cho học sinh.",
    severity: NOTIFICATION_SEVERITIES.INFO,
    audience: NOTIFICATION_AUDIENCES.ALL,
    status: NOTIFICATION_STATUSES.DRAFT,
    writtenOnDay: 40,
    publishCount: 0,
  },
  {
    title: "Thay đổi chính sách mật khẩu",
    body: "Bản nháp dành cho nhân sự, chưa gửi.",
    severity: NOTIFICATION_SEVERITIES.WARNING,
    audience: NOTIFICATION_AUDIENCES.STAFF,
    status: NOTIFICATION_STATUSES.DRAFT,
    writtenOnDay: 40,
    publishCount: 0,
  },
  {
    title: "Đăng ký thi thử IELTS đợt 1",
    body: "Đợt đăng ký đã kết thúc. Thông báo được lưu trữ để tham khảo.",
    severity: NOTIFICATION_SEVERITIES.INFO,
    audience: NOTIFICATION_AUDIENCES.ALL,
    status: NOTIFICATION_STATUSES.ARCHIVED,
    writtenOnDay: 12,
    publishCount: 1,
  },
  {
    title: "Sự cố đăng nhập đã được khắc phục",
    body: "Sự cố ngày 14/11 đã được xử lý. Cảm ơn bạn đã kiên nhẫn.",
    severity: NOTIFICATION_SEVERITIES.WARNING,
    audience: NOTIFICATION_AUDIENCES.ALL,
    status: NOTIFICATION_STATUSES.ARCHIVED,
    writtenOnDay: 14,
    publishCount: 2,
  },
  {
    title: "Phân công trực lớp tháng 11",
    body: "Lịch trực dành cho nhân sự, đã hết hiệu lực.",
    severity: NOTIFICATION_SEVERITIES.INFO,
    audience: NOTIFICATION_AUDIENCES.STAFF,
    status: NOTIFICATION_STATUSES.ARCHIVED,
    writtenOnDay: 3,
    publishCount: 1,
  },
];

export const SEED_NOTIFICATIONS: readonly StoredNotification[] = [
  ...SAMPLE_TOPICS.flatMap((topic, index) =>
    [0, 1].map((round): StoredNotification => {
      const number = index * 2 + round + 1;
      const at = isoDaysBefore(number);
      return {
        code: `${SEED_CODE_PREFIX}${String(number).padStart(4, "0")}`,
        title: round === 0 ? topic : `${topic} (follow-up)`,
        body: `${topic}. This is sample notification number ${number}, used to show the list, detail and paging states.`,
        severity: SEVERITY_CYCLE[number % SEVERITY_CYCLE.length] ?? NOTIFICATION_SEVERITIES.INFO,
        audience: NOTIFICATION_AUDIENCES.ALL,
        status: NOTIFICATION_STATUSES.PUBLISHED,
        version: 2,
        createdAt: at,
        updatedAt: at,
        publishedAt: at,
        authorId: SEED_AUTHOR,
        publishCount: 1,
      };
    }),
  ),
  {
    code: "NT-SEED-STAF-0001",
    title: "Staff briefing: next quarter roadmap",
    body: "Addressed to staff. Readers without notification:read-staff get 404, exactly like a missing notification.",
    severity: NOTIFICATION_SEVERITIES.INFO,
    audience: NOTIFICATION_AUDIENCES.STAFF,
    status: NOTIFICATION_STATUSES.PUBLISHED,
    version: 2,
    createdAt: new Date(SEED_EPOCH).toISOString(),
    updatedAt: new Date(SEED_EPOCH).toISOString(),
    publishedAt: new Date(SEED_EPOCH).toISOString(),
    authorId: SEED_AUTHOR,
    publishCount: 2,
  },
  ...EXTRA_NOTICES.map((notice, index): StoredNotification => {
    const at = isoDaysAfter(notice.writtenOnDay);
    const published = notice.status !== NOTIFICATION_STATUSES.DRAFT;
    return {
      code: `${EXTRA_CODE_PREFIX}${String(index + 1).padStart(4, "0")}`,
      title: notice.title,
      body: notice.body,
      severity: notice.severity,
      audience: notice.audience,
      status: notice.status,
      version: published ? 2 : 1,
      createdAt: at,
      updatedAt: at,
      ...(published ? { publishedAt: at } : {}),
      authorId: SEED_AUTHOR,
      publishCount: notice.publishCount,
    };
  }),
];
