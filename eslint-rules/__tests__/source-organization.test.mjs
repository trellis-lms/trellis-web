import rule from "../source-organization.mjs";
import { CWD, createRuleTester } from "./ruleTester.mjs";

const options = [
  {
    roots: [
      { path: "src/entities/instructor" },
      { path: "src/entities/learning", allow: ["learning.constants.ts"] },
      { path: "src/features/learning/learner" },
    ],
  },
];
const code = "export const value = 1;";
const nested = (filename) => ({ code, filename: `${CWD}/${filename}`, options });
const rejected = (filename) => ({ ...nested(filename), errors: [{ messageId: "capabilityFolder" }] });

createRuleTester().run("source-organization", rule, {
  valid: [
    nested("src/entities/instructor/sessions/assessmentSession.types.ts"),
    nested("src/entities/instructor/model/instructor.types.ts"),
    nested("src/entities/learning/learning.constants.ts"),
    nested("src/entities/learning/library/flashcard.types.ts"),
    nested("src/entities/instructorExtra/example.ts"),
    nested("src/features/learning/learner/home/LearnerPage.tsx"),
    { code, filename: `${CWD}/src/entities/instructor/example.ts` },
  ],
  invalid: [
    rejected("src/entities/instructor/assessmentSession.types.ts"),
    rejected("src/entities/instructor/index.ts"),
    rejected("src/entities/learning/library.types.ts"),
    rejected("src/features/learning/learner/LearnerPage.tsx"),
  ],
});
