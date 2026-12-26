import type { ExamShare } from "@/entities/questionSetSharing/questionSetSharing.api";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { QUESTION_BANK_API } from "@/entities/questionBank/questionBank.constants";
import {
  QUESTION_SET_SHARING_API as API,
  SHARED_EXAM_PAGE_SIZE,
  SHARING_ERRORS,
} from "@/entities/questionSetSharing/questionSetSharing.constants";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { randomId } from "@/shared/lib/id";
import { guard } from "./guard";
import { OWN_EXAM_SEED, SHARE_COLLEAGUES, SHARED_EXAM_SEED } from "./questionSetSharing.seed";
import { mockUsers } from "./registeredUsers";
import { json, noContent, problem, type MockContext, type MockRoute } from "./router";

/** Shares made in this page, by exam; the sample exams themselves stay in the sample store. */
const sharesByExam = new Map<string, ExamShare[]>();

type Handler = (context: MockContext, userId: string) => Response | Promise<Response>;

const signedIn = (handler: Handler) => (context: MockContext) => {
  const auth = guard(context.request, context.path);
  return "error" in auth ? auth.error : handler(context, auth.user.id);
};

const sharesOf = (examId: string) => sharesByExam.get(examId) ?? [];

const share: Handler = async ({ params, request, path }, userId) => {
  const { email } = (await request.json()) as { email: string };
  // Only a teacher can be given an exam.
  const address = email.trim().toLowerCase();
  const person = [
    ...SHARE_COLLEAGUES,
    ...mockUsers().filter((user) => user.permissions.includes(PERMISSIONS.TEACH)),
  ].find((user) => user.email === address);
  if (!person || person.id === userId)
    return problem(path, HTTP_STATUS.UNPROCESSABLE_ENTITY, SHARING_ERRORS.REFUSED, "Cannot be shared.");
  const examId = params.id ?? "";
  const existing = sharesOf(examId).find((item) => item.email === person.email);
  if (existing) return json(existing);
  const made: ExamShare = {
    id: randomId("share-"),
    name: person.displayName,
    email: person.email,
    sharedAt: new Date().toISOString(),
  };
  sharesByExam.set(examId, [...sharesOf(examId), made]);
  return json(made);
};

const revoke: Handler = ({ params, path }) => {
  const examId = params.id ?? "";
  const kept = sharesOf(examId).filter((item) => item.id !== params.shareId);
  if (kept.length === sharesOf(examId).length)
    return problem(path, HTTP_STATUS.NOT_FOUND, SHARING_ERRORS.SHARE_NOT_FOUND, "Share not found.");
  sharesByExam.set(examId, kept);
  return noContent();
};

const sharedWithMe: Handler = ({ query }) => {
  const search = query.get("q")?.toLowerCase() ?? "";
  const subject = query.get("subject");
  const page = Math.max(Number(query.get("page") ?? 0), 0);
  const size = Number(query.get("size") ?? SHARED_EXAM_PAGE_SIZE);
  const found = SHARED_EXAM_SEED.filter(
    (exam) =>
      `${exam.title} ${exam.subject ?? ""}`.toLowerCase().includes(search) &&
      (!subject || exam.subject === subject),
  );
  return json({
    items: found
      .slice(page * size, page * size + size)
      .map(({ sections: _sections, savedAt, description: _d, ...exam }) => ({
        ...exam,
        sharedAt: savedAt,
        updatedAt: savedAt,
      })),
    page,
    size,
    total: found.length,
    subjects: [...new Set(SHARED_EXAM_SEED.flatMap((exam) => exam.subject ?? []))].toSorted(),
  });
};

const read: Handler = ({ params, path }) => {
  const exam = SHARED_EXAM_SEED.find((item) => item.id === params.id);
  return exam
    ? json(exam)
    : problem(path, HTTP_STATUS.NOT_FOUND, SHARING_ERRORS.NOT_FOUND, "Exam not found.");
};

/** The reader's own exams, as the copy dialog lists them, and the copy itself. */
const ownExams: Handler = () => json({ items: [OWN_EXAM_SEED], hasNext: false });

const copyQuestions: Handler = () => json(OWN_EXAM_SEED);

export const questionSetSharingRoutes: MockRoute[] = [
  { method: HTTP_METHODS.GET, pattern: QUESTION_BANK_API.EXAMS, handler: signedIn(ownExams) },
  { method: HTTP_METHODS.POST, pattern: QUESTION_BANK_API.EXAM_COPIES, handler: signedIn(copyQuestions) },
  {
    method: HTTP_METHODS.GET,
    pattern: API.SHARES,
    handler: signedIn(({ params }) => json(sharesOf(params.id ?? ""))),
  },
  { method: HTTP_METHODS.POST, pattern: API.SHARES, handler: signedIn(share) },
  { method: HTTP_METHODS.DELETE, pattern: API.SHARE, handler: signedIn(revoke) },
  { method: HTTP_METHODS.GET, pattern: API.SHARED_WITH_ME, handler: signedIn(sharedWithMe) },
  { method: HTTP_METHODS.GET, pattern: API.READ, handler: signedIn(read) },
];
