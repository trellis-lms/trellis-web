import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { INSTRUCTOR_SCOPES } from "@/entities/instructor/model/instructor.constants";
import { PACK_IDS, PACK_LICENSES, PACK_ITEM_KINDS } from "./studyPack.constants";
import { QUESTION_KINDS, QUESTION_DIFFICULTIES } from "../studio/studio.constants";
/** Public-domain, course-free sample only; real cross-device sharing needs a backend transport. */
export function addPublicStudyPack(model: InstructorModel): InstructorModel {
  const prompts = [
    { prompt: "Which word describes an agreement?", answer: "Contract", other: "Silence" },
    { prompt: "Hợp đồng cần điều gì?", answer: "Thỏa thuận", other: "Không cần ý chí" },
    { prompt: "合同需要什么？", answer: "合意", other: "沉默" },
  ];
  const questions = prompts.map((p, i) => ({
    id: `public-pack-question-${i + 1}`,
    bankId: PACK_IDS.SAMPLE_BANK,
    courseSlug: null,
    revision: 1,
    creationKey: null,
    revisions: [
      {
        id: `public-pack-question-${i + 1}:r1`,
        number: 1,
        sealed: true,
        at: "2026-12-03T02:00:00Z",
        author: "Open learning sample",
        summary: "Public-domain example",
        payload: {
          prompt: p.prompt,
          kind: QUESTION_KINDS.SINGLE_CHOICE,
          points: 1,
          difficulty: QUESTION_DIFFICULTIES.EASY,
          subject: "Civil Law",
          contentLanguage: ["en", "vi", "zh"][i],
          options: [
            { id: "agreement", text: p.answer },
            { id: "other", text: p.other },
          ],
          correctOptionId: "agreement",
          acceptedAnswers: [],
          rationale: p.answer,
        },
      },
    ],
  }));
  const draft = {
    title: "Civil Law · open sample",
    subject: "Civil Law",
    topics: ["Agreement"],
    description: "Three short examples for trying personal study.",
    publicAlias: "Open learning sample",
    items: questions.map((q) => ({ kind: PACK_ITEM_KINDS.QUESTION, revisionId: q.revisions[0]?.id ?? "" })),
  };
  return {
    ...model,
    questionBanks: [
      ...model.questionBanks,
      {
        id: PACK_IDS.SAMPLE_BANK,
        ownerId: PACK_IDS.PUBLIC_OWNER,
        scope: INSTRUCTOR_SCOPES.PERSONAL,
        name: draft.title,
        subject: draft.subject,
        archived: true,
        writerIds: [],
        revision: 1,
      },
    ],
    questionBank: [...model.questionBank, ...questions],
    studyPacks: [
      ...model.studyPacks,
      {
        id: PACK_IDS.SAMPLE_PACK,
        ownerId: PACK_IDS.PUBLIC_OWNER,
        revision: 1,
        archived: false,
        draft,
        versions: [
          {
            ...structuredClone(draft),
            id: `${PACK_IDS.SAMPLE_PACK}:v1`,
            number: 1,
            at: "2026-12-03T02:00:00Z",
          },
        ],
      },
    ],
    packShares: [
      ...model.packShares,
      {
        id: PACK_IDS.SAMPLE_SHARE,
        token: PACK_IDS.SAMPLE_SHARE,
        packId: PACK_IDS.SAMPLE_PACK,
        revisionId: `${PACK_IDS.SAMPLE_PACK}:v1`,
        allowCopy: true,
        license: PACK_LICENSES.CC0,
        revoked: false,
        at: "2026-12-03T02:00:00Z",
      },
    ],
  };
}
export function emptyPackModel(model: InstructorModel): InstructorModel {
  return {
    ...model,
    practiceGamePreferences: {},
    practiceMilestones: [],
    feedbackTemplates: [],
    workbooks: [],
    questionFamilies: [],
    studyPacks: [],
    packShares: [],
    savedPacks: [],
    packClaims: [],
    contentImports: [],
    standaloneAssessments: [],
    standaloneSequence: 1,
    questionBanks: [],
    questionBank: [],
    questionSequence: 1,
    assessmentSessions: [],
    assessmentAttempts: [],
    gradingSubmissions: [],
    gradingRubrics: [],
    submissionDelegations: [],
    courses: [],
    teachingCohorts: [],
    courseAssignments: [],
    managedLearners: [],
    learningDocuments: [],
    withdrawals: [],
    toolLinks: [],
    activity: [],
    revokedAuthoringAssets: [],
    importedPackages: [],
  };
}
