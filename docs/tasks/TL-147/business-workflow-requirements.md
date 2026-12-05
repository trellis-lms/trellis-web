# Trellis — Business Workflow Refinement & Unified Mock UI Implementation

## 1. Objective

Continue developing the existing Trellis Web mock UI by correcting its business workflows and extending the current implementation to support the latest product direction.

This is an implementation task, not another audit or documentation task.

Repository: `tama-nguyen/trellis-web`

Baseline branch: `feat/TL-140-instructor-completion`

https://github.com/tama-nguyen/trellis-web/tree/feat/TL-140-instructor-completion

Preserve the existing work delivered for TL-3, TL-9, TL-124–138 and TL-140–146.

Do not rebuild the existing Instructor, Learner or Admin portals.

The unified learning and teaching account audit has already been completed. Its conclusions are incorporated directly into this prompt.

Do not reread, regenerate or summarize the previous audit reports. Do not perform another repository-wide audit.

Read `AGENTS.md` and the applicable repository skills, then inspect only the source files required for each implementation slice.

## 2. Product direction

Trellis is an Interactive Assessment and Adaptive Learning Platform supporting:

- University instructors.
- University students.
- Independent learners.
- Private tutors.
- School students, subject to eligibility and safeguarding policies.

The core workflow is:

Import educational content → Create exercises → Generate validated variants → Assign activities → Monitor learners → Grade submissions → Identify knowledge gaps → Assign follow-up practice.

Trellis must support education beyond English and Chinese without removing the existing language-learning features.

The following capabilities are out of scope:

- Native PowerPoint presentation software.
- AI-generated PPTX, Word or PDF files.
- Slide synchronization.
- Lecture recording and replay.
- Video upload, hosting or streaming.
- Generic AI features without a clear educational purpose.

Educators may upload downloadable teaching materials or share approved external links.

Core teaching and learning capabilities must not require a paid subscription or administrator approval.

## 3. Implementation boundaries

Implement frontend mock UI and meaningful mock business interactions only.

- Preserve existing architecture, design tokens, Astryx components, localization and source organization.
- Follow the existing entities/features/UI separation.
- Reuse existing typed commands, pure transitions, selectors, revision checks and scenario providers.
- Keep mock state transitions consistent across affected screens.
- Do not modify backend repositories, database schemas or generated contracts.
- Do not introduce fake production APIs.
- Do not add dependencies unless strictly necessary.
- Do not update Jira or Confluence.
- Preserve uncommitted work.
- Do not commit or push unless explicitly requested.

Mock processing, generated AI candidates and simulated live activity must be presented honestly as mock behavior.

Inspect existing capabilities before extending them. Do not create duplicate pages, stores, engines or workflows.

## 4. Phase 1 — Unified learning and teaching account

Related requirement: TL-147.

### Business rules

Every active, eligible registered user can access both Learning and Teaching modes.

Learning and Teaching are UI contexts, not mutually exclusive account types.

No administrator approval, global instructor grant, VIP subscription or separate registration is required for personal teaching.

Institutional teaching authority remains explicitly assigned within the relevant organization.

Switching modes must never grant institutional or administrative privileges.

### Existing implementation to reuse

- `LearningShell.tsx`
- `LearningMobileNav.tsx`
- `useInstructorModel.ts`
- `LearnerPreviewProvider.tsx`
- Existing authenticated user/session model.
- Existing `/learn`, `/learner-preview` and `/studio` routes.
- Existing role/capability-aware navigation.

### Required implementation

Add a professional account dropdown containing:

- Current account identity.
- Learning mode.
- Teaching mode.
- Current active context.
- Account settings.
- Existing theme/language actions where appropriate.
- Sign out.

Use existing route constants and navigation conventions.

Support desktop and mobile mode switching without logout, account replacement or token mutation.

Resolve the correct Learning destination in mock mode without exposing preview-only routes in production.

The same authenticated identity must be used in both modes.

Replace default sample-instructor behavior for the personal onboarding scenario with an appropriate first-use empty state:

- Create your first class.
- Create a question bank.
- Prepare an assignment.
- Import questions.

Keep existing developer personas and fixture scenarios available for testing, but separate them from normal product controls.

Preserve committed mock data when users navigate between areas. Handle unsaved drafts safely. Clear private state when the authenticated account changes.

Do not implement a global role mutation when the user changes UI mode.

## 5. Phase 2 — Personal teaching and institutional teaching

Related requirements: TL-147, TL-16, TL-37, TL-38.

The application must support both institutional education and independent tutoring.

A personal tutor must not be forced to create an organization, complete a curriculum or publish a course before assigning homework.

Review and extend:

- `TeachingGroupsPage.tsx`
- `teachingGroups.types.ts`
- `teachingGroups.preview.ts`
- `instructor.types.ts`
- `learnerManagement.preview.ts`
- Existing course creation and group detail components.

### Personal teaching workflow

The user enters Teaching Mode → Creates a private class → Invites learners → Adds learning resources → Creates or selects exercises → Assigns homework → Reviews submissions.

Required capabilities:

- Create, edit and archive personal classes.
- View class members.
- Invite learners through a scoped invitation link or code.
- Display pending, accepted, expired and revoked invitations.
- Remove members without silently deleting historical learning results.
- Assign exercises to an entire class or selected learners.
- Display class-level and learner-level progress.
- Access homework, assessments and resources directly from the class.

Personal classes may optionally link to existing courses.

Do not require a course association for every private class.

Reuse the current cohort/group model where practical. Do not create a second independent class management system.

### Institutional teaching workflow

Preserve:

- Organization-managed cohorts.
- Assigned instructors.
- Published course versions.
- Institutional enrollment.
- Existing course assignments and permissions.

An instructor can work within personal or institutional contexts.

The selected context must determine available resources and actions.

Do not display organization-admin-only creation restrictions for personal classes.

Do not grant personal class owners authority over institutional resources.

## 6. Phase 3 — Subject-aware courses and reusable question banks

Related requirements: TL-16, TL-21, TL-149, TL-150.

Existing `QuestionPayload` includes `language` and `skill`, while `AuthoredQuestion` requires `courseSlug`.

This is too restrictive for general educational assessments.

Review and extend:

- `questionAuthoring.types.ts`
- `questionAuthoring.preview.ts`
- Existing question bank pages and editors.
- Existing course creation models.
- Learning objective models.
- Existing rich-text editor and asset handling.

### Business requirements

A teacher can create and manage questions without first creating a course.

Questions should belong to an authorized personal or institutional bank.

Questions may optionally be associated with courses, topics and learning objectives.

Support an extensible subject taxonomy.

Examples:

- English.
- Chinese.
- Mathematics.
- Computer Science.
- Operating Systems.
- Database Systems.
- Physics.
- Chemistry.
- Other subjects.

Do not hardcode these examples as the final subject catalogue.

Language-specific frameworks such as CEFR or HSK must remain available for relevant language courses, but must not be mandatory for Mathematics or Computer Science.

Preserve existing question revisions, stable option IDs, correctness validation and pinned assessment references.

Provide question-bank organization through meaningful filters such as subject, topic, difficulty and question type.

Do not build a second question bank solely for private tutors.

## 7. Phase 4 — Question import and variant generation

Related requirements: TL-149, TL-150, TL-154.

Extend the existing question bank and authoring experience.

### Import existing questions

Educators should be able to import an existing question document rather than entering every question manually.

Mock the workflow for JSON, CSV, XLSX, DOCX and PDF.

Distinguish two user actions:

1. Import existing questions and answers.
2. Generate new questions from learning materials.

The first preserves existing question content. The second creates new candidates requiring review.

Required workflow:

Select source → Import preview → Validate → Reconcile answer keys → Review exceptions → Approve selected questions → Save to question bank.

Support meaningful sample scenarios:

- Valid question.
- Missing answer.
- Conflicting answer key.
- Invalid option reference.
- Duplicate question.
- Unsupported content.
- Question containing an image, formula or code.

Do not invent missing answers automatically.

Do not pretend that arbitrary PDF/DOCX parsing is already implemented. Use approved fixtures for unsupported runtime capabilities.

### Question variants

Allow educators to select a master question and create related exercise variants.

Reuse existing question revisions and Admin question family review concepts.

Support:

- Original question preview.
- Learning objective.
- Parameter-based variants.
- Semantic variants.
- Difficulty adjustments.
- Alternative distractors.
- Correct-answer validation.
- Review and approval.
- Save approved variants.
- Assign approved variants.

Use deterministic computation for sample numerical exercises wherever possible.

AI-generated candidates remain drafts until approved.

Include at least one Mathematics example, one language exercise and one Computer Science example.

Do not execute arbitrary user-provided evaluator code.

Assigned question variants must preserve their exact content and correct answer even if the master question changes later.

Admin review must remain an oversight capability, not a mandatory approval gate for every ordinary private homework exercise.

## 8. Phase 5 — Unified assignment and assessment delivery

Related requirements: TL-140–146, TL-151.

The branch already contains substantial assessment operations.

Reuse:

- `assessmentSession.types.ts`
- `assessmentSession.constants.ts`
- `assessmentSession.preview.ts`
- `sessionParticipants.preview.ts`
- `sessionResults.preview.ts`
- Existing grading and activity models.
- Existing assessment builder, settings, participants, results and insights pages.

Do not replace these features.

### Business distinctions

Keep the following concepts clear:

- Assessment: reusable definition containing questions and grading rules.
- Assignment or delivery: an assessment given to particular learners under defined policies.
- Attempt: one learner's actual execution.
- Result: graded outcome with explicit disclosure rules.

Homework, practice, classroom exercises and examinations should reuse existing assessment concepts rather than create four independent engines.

Allow an educator to:

- Create or reuse an assessment.
- Assign it to a personal class or institutional cohort.
- Assign it to selected learners.
- Configure availability, deadline, duration and attempts.
- Configure feedback and AI assistance.
- Publish the activity.
- Monitor participant status.
- Review submissions.
- Grade and release results.

Support independent homework without requiring a published course version, while preserving pinned course-version requirements for existing institutional delivery.

Maintain current revision and disclosure safeguards.

Do not silently change existing exam presets or historical result semantics.

## 9. Phase 6 — Connected Instructor and Learner mock workflows

This is a critical requirement.

The existing Instructor and Learner previews use separate fixture providers. Independent UI demonstrations are insufficient to validate the intended product workflow.

Implement the smallest shared mock business-state boundary required to connect both sides.

Preserve existing capability-owned transitions. Do not move all domain logic into one large React provider.

Required cross-portal behavior:

- An instructor creates an assignment.
- An eligible learner can see that assignment.
- The learner starts an attempt.
- The learner saves and submits answers.
- The instructor sees updated participant progress.
- The instructor reviews or grades the submission.
- The instructor releases authorized results.
- The learner sees the released result.
- Historical attempts and grades remain consistent.

Use distinct mock identities when demonstrating educator-versus-learner actions. One account may hold both roles in different contexts, but a user must not automatically become their own grader or retrieve restricted exam keys.

Use shared identifiers and authoritative mock records instead of unrelated copies of the same assignment or result.

A mode switch must not reset committed business data.

Do not expose instructor answer keys, private grading notes or unrestricted participant data through learner-facing mock selectors.

Preserve developer scenario controls, but keep them separate from product interactions.

## 10. Phase 7 — Real-time classroom activities

Related requirement: TL-152.

Do not build a slide presentation tool.

Teachers continue using PowerPoint or other external tools during class.

Trellis supports short interactive exercises that can be launched during teaching.

Reuse existing assessment delivery, participant and insights components.

Required workflow:

Select questions → Create classroom activity → Share join code → Start → Learners answer → Teacher monitors progress → Teacher intervenes → End → Review results.

Provide:

- Teacher-paced activities.
- Self-paced activities.
- Participant progress.
- Question-level response distribution.
- Unanswered/correct/incorrect states.
- Learners requesting help.
- Targeted hints.
- Follow-up questions.
- Pause and resume.
- Completion and session results.

Do not duplicate the existing Exam/Practice delivery engine.

Choose an extension of the existing session mode or policy model based on current code.

Pause/resume for a classroom exercise must not silently change official exam deadlines.

Mock real-time updates using the shared mock state. Do not introduce actual WebSocket, Redis or Kafka integrations.

## 11. Phase 8 — Guided learning and adaptive homework

Related requirement: TL-153.

Reuse existing Learner L2–L5 capabilities, including skill evidence, personalization, study plans, tutor and privacy settings.

Extend the educational workflow instead of replacing these features.

Required capabilities:

- Guided exercise steps.
- Contextual hints.
- Retry with an equivalent variant.
- Immediate feedback when permitted.
- Record incorrect steps and attempts.
- Track learning objectives.
- Identify weak topics from available evidence.
- Suggest follow-up exercises.
- Allow tutors to review and assign recommended homework.
- Display learner progress over time.

Use rule-based recommendations for mock scenarios.

Do not pretend to train or execute a Machine Learning model.

Missing evidence is not equivalent to zero mastery.

AI tutor assistance must respect assessment mode, consent, source access and disclosure policies.

Do not expose official examination solutions through practice, tutor, citations or variant-family views.

## 12. Phase 9 — Material sharing and storage limits

Related requirement: TL-148.

Reuse existing material models, approved asset references and material lifecycle components.

Support downloadable resources associated with classes, courses, lessons or assignments as appropriate.

Examples:

- PDF.
- PPTX.
- DOCX.
- Images.
- Approved external links.

Provide storage usage, configurable limits, maximum file-size validation, unsupported-file errors and file lifecycle states.

Do not introduce video upload, slide rendering or a generic document editor.

Existing material provenance, source eligibility, withdrawal and access rules must remain intact.

Do not duplicate file metadata simply because the same resource is shared with multiple classes.

Represent upload/scan/download behavior honestly within mock-only constraints.

## 13. UX requirements

The application is intended for ordinary teachers, tutors and students, not software engineers.

Use existing Astryx design patterns and semantic design tokens.

Keep actions easy to discover and avoid unnecessary configuration steps.

Use familiar educational terminology:

- My classes.
- Question bank.
- Import questions.
- Create homework.
- Start classroom activity.
- Student progress.
- Review answers.
- Generate similar exercises.
- Release results.

Avoid exposing internal terminology such as entity, artifact, projection, pipeline, revision identifier, provider invocation and idempotency.

Technical details may remain in specialist Admin or Operations views.

Preserve Vietnamese, English and Chinese localization.

Validate desktop and mobile interactions, keyboard navigation, focus management and both themes.

Use meaningful empty, loading, error, forbidden and recovery states.

Do not redesign the application merely for visual novelty.

## 14. Acceptance scenarios

Verify these workflows using existing browser/mock tooling where possible.

### A. New user becomes a tutor

Register/sign in → Switch to Teaching → Create a private class → Create or import questions → Assign homework.

No administrator approval or mandatory course creation.

### B. Existing university student also teaches

Access enrolled university course → Switch to Teaching → Manage private class → Return to Learning.

The same identity and committed learning/teaching data are preserved.

### C. Teacher imports a question bank

Import sample document → Review answer-key conflicts → Approve valid questions → Create assessment.

Only approved questions enter the reusable bank.

### D. Connected homework

Teacher assigns homework → Eligible learner completes it → Teacher reviews and releases result → Learner sees result.

Both portals reflect the same underlying mock records.

### E. Interactive classroom

Teacher starts activity → Learners answer → Progress updates → Teacher provides hints or follow-up questions → Session ends.

No slide rendering or video hosting.

### F. Adaptive tutoring

Learner answers incorrectly → Teacher creates or selects equivalent variants → Assigns follow-up homework → Reviews improvement.

### G. Examination integrity

Learner starts an exam → Attempts to access restricted answers through Learning or Teaching views → Access remains denied under the mock business policy.

### H. Institutional and personal isolation

User owns a private class but is only a learner in a university context.

Personal teaching ownership never provides institutional instructor or platform-admin authority.

### I. Regression

Existing instructor course authoring, versioning, grading, disclosure policies, offline assessment, learner practice, AI tutor and Admin workflows remain usable.

Do not claim mock acceptance proves production security.

## 15. Execution strategy and token efficiency

Work incrementally in the phase order above.

For each phase:

1. Inspect the relevant existing implementation.
2. Identify the smallest business gap.
3. Extend existing models and transitions.
4. Implement or refine the relevant UI.
5. Verify the affected workflow.
6. Continue to the next phase.

Skip already-correct functionality. Do not implement the same capability twice.

Do not rescan unrelated repositories or regenerate previously completed audit reports.

Do not repeatedly read large SRS documents. Use the requirements embedded in this prompt and retrieve a specific Jira requirement only when resolving an actual conflict.

Keep phase summaries short.

If the context budget is insufficient, complete a coherent working slice and record the exact remaining work without claiming completion.

Follow repository testing policy in `AGENTS.md`. Run existing checks such as typecheck, lint, formatting and i18n validation. Use browser scenarios for changed workflows. Do not introduce a large feature-test suite unless authorized.

## 16. Deliverables

The primary deliverable is working frontend mock code with coherent educational workflows.

Create only one concise implementation handoff:

`docs/tasks/TL-147/business-workflow-refinement.md`

Include:

- Branch and baseline commit.
- Existing capabilities reused.
- Implemented business changes.
- Routes and source files changed.
- Connected workflows demonstrated.
- Remaining mock/runtime limitations.
- Unresolved product decisions.
- Relevant Jira mappings.
- Actual verification results.

Do not generate another comprehensive audit package.

At completion, report the implementation results and remaining gaps. Do not mark Jira runtime stories as complete based on mock implementation.

The objective is not more pages. The objective is a coherent platform where anyone eligible can learn, teach, create classes, assign exercises, assess learners and improve learning outcomes using the same existing Trellis foundation.
