import { IMPORT_SCHEMA_VERSION, IMPORT_LIMITS } from "./contentImport.constants";
import { QUESTION_KINDS, QUESTION_DIFFICULTIES } from "../studio/studio.constants";
const STRUCTURED_ITEMS_SCHEMA = {
  type: "array",
  minItems: 2,
  maxItems: 6,
  items: {
    type: "object",
    additionalProperties: false,
    required: ["id", "text"],
    properties: {
      id: { type: "string", minLength: 1 },
      text: { type: "string", minLength: 1, maxLength: IMPORT_LIMITS.TEXT_FIELD },
    },
  },
} as const;
export const CONTENT_IMPORT_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Trellis content import v1",
  type: "object",
  additionalProperties: false,
  required: ["schemaVersion", "questions"],
  properties: {
    schemaVersion: { const: IMPORT_SCHEMA_VERSION },
    groups: {
      type: "array",
      maxItems: IMPORT_LIMITS.ROWS,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "passage"],
        properties: {
          id: { type: "string", minLength: 1 },
          passage: { type: "string", maxLength: IMPORT_LIMITS.TEXT_FIELD },
        },
      },
    },
    answerKey: { type: "object", additionalProperties: { type: "array", items: { type: "string" } } },
    questions: {
      type: "array",
      minItems: 1,
      maxItems: IMPORT_LIMITS.ROWS,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["localId", "kind", "prompt"],
        properties: {
          localId: { type: "string", minLength: 1 },
          kind: { enum: Object.values(QUESTION_KINDS) },
          prompt: { type: "string", minLength: 1, maxLength: IMPORT_LIMITS.TEXT_FIELD },
          points: { type: "number", exclusiveMinimum: 0, maximum: 100, multipleOf: 0.01, default: 1 },
          difficulty: { enum: Object.values(QUESTION_DIFFICULTIES), default: "easy" },
          subject: { type: "string" },
          topic: { type: "string" },
          contentLanguage: { type: "string", pattern: "^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$" },
          groupId: { type: "string" },
          passage: { type: "string", maxLength: IMPORT_LIMITS.TEXT_FIELD },
          options: {
            type: "array",
            maxItems: 6,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "text"],
              properties: {
                id: { type: "string", minLength: 1 },
                text: { type: "string", minLength: 1 },
                correct: { type: "boolean" },
              },
            },
          },
          answer: { type: "array", items: { type: "string" } },
          matching: {
            type: "object",
            additionalProperties: false,
            required: ["left", "right", "answer"],
            properties: {
              left: STRUCTURED_ITEMS_SCHEMA,
              right: STRUCTURED_ITEMS_SCHEMA,
              answer: {
                type: "array",
                minItems: 2,
                maxItems: 6,
                uniqueItems: true,
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["leftId", "rightId"],
                  properties: { leftId: { type: "string" }, rightId: { type: "string" } },
                },
              },
            },
          },
          ordering: {
            type: "object",
            additionalProperties: false,
            required: ["items", "answer"],
            properties: {
              items: STRUCTURED_ITEMS_SCHEMA,
              answer: {
                type: "array",
                minItems: 2,
                maxItems: 6,
                uniqueItems: true,
                items: { type: "string" },
              },
            },
          },
          acceptedAnswers: { type: "array", items: { type: "string" } },
          explanation: { type: "string" },
          manualGrading: { type: "boolean" },
        },
      },
    },
  },
} as const;
export const CONTENT_IMPORT_EXAMPLE = JSON.stringify(
  {
    schemaVersion: IMPORT_SCHEMA_VERSION,
    groups: [
      { id: "law", passage: "A contract requires agreement. Hợp đồng cần sự thỏa thuận. 合同需要合意。" },
    ],
    questions: [
      {
        localId: "1",
        kind: "singleChoice",
        prompt: "What is required?",
        groupId: "law",
        contentLanguage: "en",
        points: 0.25,
        options: [
          { id: "A", text: "Agreement", correct: true },
          { id: "B", text: "Silence" },
        ],
        answer: ["A"],
        explanation: "The passage explicitly names agreement.",
      },
      {
        localId: "2",
        kind: "multiChoice",
        prompt: "Select the even numbers.",
        options: [
          { id: "A", text: "2" },
          { id: "B", text: "4" },
          { id: "C", text: "5" },
        ],
        answer: ["A", "B"],
      },
      {
        localId: "3",
        kind: "trueFalse",
        prompt: "Hợp đồng cần sự thỏa thuận.",
        contentLanguage: "vi",
        options: [
          { id: "true", text: "Đúng" },
          { id: "false", text: "Sai" },
        ],
        answer: ["true"],
      },
      {
        localId: "4",
        kind: "shortAnswer",
        prompt: "合同需要什么？",
        contentLanguage: "zh",
        acceptedAnswers: ["合意"],
        explanation: "按原文回答。",
      },
      {
        localId: "5",
        kind: "essay",
        prompt: "Explain agreement using an example.",
        manualGrading: true,
        explanation: "Evaluate the explanation and supporting example.",
      },
    ],
  },
  null,
  2,
);
export const CONTENT_TEXT_EXAMPLE = `GROUP law
PASSAGE: A contract requires agreement.
| Hợp đồng cần sự thỏa thuận. 合同需要合意。
QUESTION 1 [singleChoice]
PROMPT: What is required?
LANGUAGE: en
POINTS: 0.25
A. [correct] Agreement
B. Silence
EXPLANATION: The passage names agreement.
END
ENDGROUP
ANSWER_KEY
1: A
END_ANSWER_KEY`;
export const CONTENT_TEXT_GRAMMAR = `QUESTION <localId> [singleChoice|multiChoice|trueFalse|shortAnswer|essay]
PROMPT: <text>
| <continuation line for the preceding text field>
SUBJECT: <optional; omitted subject inherits the selected bank>
TOPIC: <optional>
LANGUAGE: <optional language tag, e.g. vi, en, zh>
DIFFICULTY: easy|medium|hard (default easy)
POINTS: <positive number, two decimal places; default 1>
<optionId>. [correct] <option text; marker is optional>
ANSWER: <one or more comma-separated option IDs>
ACCEPTED: <short-answer alternatives separated by |>
MANUAL: true (essay only, or supply EXPLANATION as grading guidance)
EXPLANATION: <optional explanation / essay grading guidance>
END
Group passage: GROUP <id>, PASSAGE: <text>, questions, ENDGROUP.
True/false option IDs must be true and false.
Matching and ordering use the JSON schema, with stable item IDs and explicit pair/order arrays; this text grammar does not parse them.
ANSWER_KEY ... END_ANSWER_KEY: one <localId>: <IDs separated by commas> per line.
For short answers, ANSWER_KEY contains exact accepted text; use ACCEPTED for alternatives.
Blank lines and # comment lines are ignored. Unknown lines are errors. All strings are inert text.
Inline, ANSWER/ACCEPTED and answer-table values must agree, or a human must resolve the conflict.`;
