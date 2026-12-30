# Business flows for the personal teacher: plan

Status: approved by the owner 2026-12-19 (D1–D5 below; D6–D10 added 2026-12-20). Checked against the
code on 2026-12-22: P0 to P7 are built and committed (P0–P5 and most of P7 on `main`; video lesson,
review and teacher home work on `feat/TL-215-personalized-video`, up to `e8d1b36`). P8 is not
finished. The second full walk (§9) is not recorded in `walkthrough.md`. Sections 1, 2 (except where a
later note says otherwise) and the phase tables are kept as the record of what was planned; §6, §10
and the "As built" notes say what the product is now. Route names written `/learner-preview/...` below
are now `/learn/...`.

## 1. Why

The mock grew screen by screen and the owner found teacher and student disconnected. An audit on
2026-12-19 showed that only two student paths read the instructor preview store (the teacher's mock
store):

- joining a class with a code (`PersonalClassEnrollment`);
- taking a round (`LearnerAssessmentRuntime` on `/learner-preview/assignments`).

Every other student page runs on its own fixture:

- courses, progress and assignments (`course.fixtures`, `progress.fixtures`, `teaching.fixtures`);
- the result page (`assessment.fixtures`);
- messages (`messaging.fixtures`);
- review, library and tutor (the learner preview model).

Courses, study packs and static analytics were mocked for a product that has no courses.

Rule from now on (also `.agent-skills/mock-ui/SKILL.md` §0): a screen exists only as a step of a
chain below, and teacher and student read and write the same mock store.

## 2. Decisions (accepted 2026-12-19)

| #                                                                                                                                                                                                                           | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1                                                                                                                                                                                                                          | Exam from a link (C10)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | —                                                                                                                                                                                                                      | public round code, open/close the link, take as a signed-in non-member or as a guest (name, optional email) on the attempt |
| Full-screen exam page with leave/return record (D9)                                                                                                                                                                         | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | attempt integrity events (left, returned, full screen left; UTC time, duration) appended during the attempt, count and timeline on the hand-in, round settings "require full screen" and "auto hand-in after N leaves" |
| Attempt record for the teacher (P6.1)                                                                                                                                                                                       | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | per attempt: client label and IP at start and hand-in (from the request, IP masked for teachers, full for admins), hand-in kind, integrity events; flags in the results list                                           |
| Courses are retired. That covers course pages, course editing, publishing and versions, course assignments, course admission requests, and course exams. The backend course module stays untouched; the web stops using it. |
| D2                                                                                                                                                                                                                          | Student video self-study (paste your own link) stays as a secondary entry under "Self-study"; teacher video lessons are the main path.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| D3                                                                                                                                                                                                                          | Student extras are removed from the sidebar and deleted in P2. They are the AI tutor, pronunciation, study plan, notes, bookmarks, achievements, practice modes, library, workbooks, revisions, study packs and catalog. None is a chain step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| D4                                                                                                                                                                                                                          | Averages across papers of different totals use the 10-point scale (`GRADE_SCALE`); a single paper shows its own total (73/100).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| D5                                                                                                                                                                                                                          | Notifications have no sidebar entry: a bell in the shared header opens a popover, and "See all" opens the restyled page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| D6                                                                                                                                                                                                                          | Times (owner, 2026-12-20): every stored time is a UTC instant (ISO 8601 with `Z`; `TIMESTAMPTZ` in the database). No time zone is stored with it. Screens show every time in the viewer's own local time zone (the browser's), and a time the user types is read in that zone and saved as UTC. Relative labels ("2 hours ago") count from the class clock in the mock and from server time in production.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| D7                                                                                                                                                                                                                          | Assigning (2026-12-20): "Giao đề" creates and opens the round in one step (scheduled when its opening time is in the future); "Lưu nháp" keeps it as a draft. Creating or opening a round asks for no reason; a reason is asked only when changing a round students may already have started.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| D8                                                                                                                                                                                                                          | Invite codes (2026-12-20): 6 characters from an alphabet without look-alikes (no 0/O/1/I/L), shown as `K7Q-4MP`; joining accepts any case, with or without the dash. Codes are unique, single-use and expire after 7 days.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| D9                                                                                                                                                                                                                          | Taking an exam (owner, 2026-12-20): answering happens on its own full-screen page, outside the app shell (no sidebar or top bar; only the exam title, timer, progress and "Nộp bài"). "Bắt đầu làm bài" opens it and asks the browser for full screen. Until hand-in the page records every time the taker leaves and comes back (tab or window hidden, focus lost, full screen left), with UTC times and time away. The taker sees a warning and the count ("Bạn đã rời bài 2 lần"); the teacher sees the count and the timeline on the hand-in and in grading. The same page serves class rounds and link takers (C10). The round's "Bảo mật" settings say whether full screen is required. Phones that cannot go full screen (iPhone Safari) still get the leave/return record. By default leaves are only recorded and the taker is warned; the teacher may turn on "hand in automatically after N leaves" in the round's "Bảo mật" settings (owner, 2026-12-20). |
| D10                                                                                                                                                                                                                         | Review scheduling (owner confirmed FSRS, 2026-12-20): FSRS instead of fixed intervals or SM-2, target retention 0.9, 10 new cards and 100 reviews per day by default (learner may change), study day starts 04:00 viewer local time, sessions in batches of 20. One card per word (base form), extra sentences join it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

## 3. Roles and mock accounts

| Role      | Mock account (header switcher) | Identity in the store                                    | Seed                                                         |
| --------- | ------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------ |
| Teacher   | Lan Chi                        | `EXAMPLE_TEACHER`, owner of every class, exam and lesson | 2 classes, 2 exams with games, 7 rounds, 1 video lesson (P3) |
| Student   | Minh Anh                       | member `1002` of "Foundations · Winter"                  | an open round, a released result, a video lesson to do       |
| Student 2 | Hana Kim (new mock account)    | member `1021` of "Evening web class"                     | one result waiting to be released                            |

P1 puts the auth id → member id map (`u-member` → `1002`) in one constant in
`entities/learning/preview`. Today the match is made in several places.

## 4. Store model (instructor preview store, `trellis.instructorPreview.v{N}`)

Every change below bumps `VERSION`.

| Key                                                                                                                                             | Status           | Purpose                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `teachingCohorts`                                                                                                                               | exists           | classes, members, invite codes                                                                                                                                                                           |
| `questionBanks`, `questionBank`                                                                                                                 | exists           | questions                                                                                                                                                                                                |
| `standaloneAssessments`                                                                                                                         | exists           | exams and their versions                                                                                                                                                                                 |
| `assessmentSessions`                                                                                                                            | exists           | rounds: exam, classes, window, attempts, release rules                                                                                                                                                   |
| `assessmentAttempts`, `gradingSubmissions`                                                                                                      | exists           | hand-ins and essay grades                                                                                                                                                                                |
| `videoLessons`                                                                                                                                  | **new (P3)**     | `{id, ownerId, youtubeId, title, language, transcript: Cue[], keySentenceIds, vocabulary, examId?, revision}`                                                                                            |
| `videoAssignments`                                                                                                                              | **new (P3)**     | `{id, lessonId, cohortIds, opensAt, dueAt, requiredSteps}` with steps `watch`, `shadow`, `dictation`, `quiz`                                                                                             |
| `videoProgress`                                                                                                                                 | **new (P3)**     | `{assignmentId, learnerId, watchedCueIds, dictationScore, savedWords, quizAttemptId?, completedAt?}`                                                                                                     |
| `inboxReads`                                                                                                                                    | **built (P5)**   | the inbox items are derived from the chain data; only who read what is stored                                                                                                                            |
| `messaging`                                                                                                                                     | **new (P5)**     | `{conversations, messages, sequence}`: one class thread per class (members from the roster) plus 1:1 threads; read mark per person; messages keep an author id, hide, save and reaction lists per person |
| `courses`, `courseAssignments`, `studyPacks`, `workbooks`, `learningDocuments`, `withdrawals`, `toolLinks`, admission rows of `managedLearners` | **removed (P2)** | not chain steps (D1, D3)                                                                                                                                                                                 |

**As built (2026-12-22, store version 40):** the store also holds `questionFamilies`, `contentImports`,
`gradingRubrics`, `suspendedLearners`, `activity`, `reviewCards`, `reviewLogs`, `exerciseAttempts`,
`sentenceCardSettings`, `reviewGuideSeen`, `reviewGameRuns`, `selfStudySets`, `selfStudyRuns`,
`inboxReads` and `messaging` (`entities/instructor/model/instructor.types.ts`). There is no
`notifications` or `releases` table: releases sit on the round.

The Students page becomes a selector over `teachingCohorts[].members` and needs no table of its own.

## 5. Chains, step by step

Format: **actor, screen**: action → what is written → where it shows next.

### C1 Class and invite

1. **Teacher, `/studio/cohorts`:** "Create class" (name, description) → `teachingCohorts` → class card.
2. **Teacher, `/studio/cohorts/[id]`:** "Invite students" → `personal.invitations` (code, expiry) → side
   panel with copy and revoke.
3. **Student, `/learner-preview/classes`:** "Join with code" → `members` and the accepted invite →
   - the student's "My classes";
   - the teacher's roster;
   - a "student joined" notification for the teacher (P5).

### C2 Exam

1. **Teacher, `/studio/assessments/new/text`** (text builder with games), **or "From question bank"**
   → `standaloneAssessments` (revision 1) and bank questions → exam card.
2. **Teacher, `/studio/assessments/exams/[id]`:** "New version" → a new revision. Earlier rounds keep
   theirs.

### C3 Video lesson (new)

1. **Teacher, `/studio/video-lessons/new`, step 1:** paste a YouTube URL and choose the language.
   - Mock mode takes the transcript from `videoStudy.fixtures` by YouTube id.
   - Otherwise the teacher uploads a caption file (reuses `videoStudy.vtt.ts` and `uploadedCaptions.ts`).
2. **Teacher, step 2:** mark key sentences; edit the vocabulary (word, meaning, sentence); optionally
   attach one exam from C2 as the end-of-lesson quiz → `videoLessons`.
3. **Teacher, `/studio/video-lessons`:** lesson cards showing thumbnail, title, length, key sentences
   and words, times assigned and completion rate.

### C4 Assign

1. **Exam round.** Exam page → "Assign" → `/studio/assessment-sessions/new?assessment=` (exists) →
   `assessmentSessions`.
2. **Video lesson.** Lesson page → "Assign" dialog with classes, open date, due date and required
   steps → `videoAssignments`.
3. **The student sees both** on home ("To do") and in `/learner-preview/assignments`, sorted by due
   date. P5 adds a "new assignment" notification.

### C5 Student does the work

1. **Exam.** Assignment → round → `LearnerAssessmentRuntime` (exists) → `assessmentAttempts`. The
   teacher's round roster updates.
2. **Video lesson.** `/learner-preview/assignments/video/[assignmentId]` reuses the `VideoStudyPage`
   parts (transcript, shadowing, dictation, words), fed by the lesson instead of a pasted link →
   `videoProgress`. A required quiz opens the runtime for the attached exam.
3. **Review.** `/learner-preview/review` builds games and flashcards from the exams the student took
   and from `videoProgress.savedWords`.

### C6 Grade and release

1. Objective answers are scored at hand-in (exists).
2. **Teacher, round hub → hand-in → `/studio/grading/[submissionId]`** (exists): grade essays →
   `gradingSubmissions`.
3. **Teacher, round hub → "Results and release":** apply the release rules → `releases`.
4. **Student, `/learner-preview/results` and `/learner-preview/results/[attemptId]`** (new; they
   replace the fixture `/assessments/.../attempts/...`): score, feedback, and the answers the rules
   allow. P5 adds a "result released" notification.

### C7 Follow

| Who     | Screen                  | Shows                                                                                 |
| ------- | ----------------------- | ------------------------------------------------------------------------------------- |
| Teacher | home                    | needs attention: live rounds, papers to grade, results to release, video lessons due  |
| Teacher | class page              | roster with hand-ins, 10-point average and last hand-in per student (done 2026-12-19) |
| Teacher | `/studio/learners/[id]` | every round and video lesson of the student, across classes                           |
| Teacher | exam page, lesson page  | rounds and assignments with completion                                                |
| Student | home                    | to do, recent results, finished assignments this week                                 |

### C8 Messages and notifications

1. **Messages.** Teacher `/studio/messages` and student `/learner-preview/messages` are views of
   `conversations` (class threads and 1:1 threads), each in its own area's sidebar.
2. **Notifications.**
   - **Bell.** In `AppTopBar` for both areas. It shows the unread count and a popover with the 8
     latest items (each links to its object) plus "Mark all read".
   - **Page.** "See all" opens `/notifications`: grouped by day (today, this week, earlier), unread
     marked, a filter (all, unread, kind), and the round row style (icon tile, title, object, time).
3. **Admin notices.** `/admin/notifications` today renders the personal inbox, so nothing can be
   written there. It becomes the management page: a filtered, paged table (status draft / published /
   archived, severity, audience, module that raised it, publish date range), a compose form (title,
   body, severity (information or warning; the product has no urgent level), audience, publish now or keep as draft), and publish / archive actions. A notice
   published here reaches the right inboxes and bells; the inbox stays at `/notifications`.
4. **Chain events.** Student joined (teacher), new assignment and result released (student), hand-in
   waiting for grading (teacher). Each writes one inbox item per recipient, linked to its object.

### C9 Exam without a class (owner, 2026-12-20; built in the mock)

1. **Writing never needs a class.** The text builder, "Build from question bank" and "Save" never read a
   class; an exam saved with no class stays in the exam list. Only handing it out needs one: the assign
   form (`/studio/assessment-sessions/new`) asks for a class and says so when there is none.
2. **Assign with the class chosen.** On the exam page, "Assign" opens a small dialog to pick the class and
   continues to the assign form with `?class=<id>` preselected (`NEW_SESSION_CLASS_PARAM`). On the class
   page, "Assign an exam" opens the exam list with `?class=<id>`: a banner names the class and each exam
   card leads straight to that class's assign form. With no active class the exam page shows a short note
   and a "Create a class" link instead of "Assign"; the exam is unchanged.
3. **Use questions.** The exam page has "Use questions": tick questions of this exam and add them to
   another exam of the teacher (a new version of it; rounds already given keep theirs) or to a new exam.
   The source exam is unchanged; the teacher lands on the target exam with a toast. Only exams on the same
   question bank are offered, since one exam draws from one bank. Command: `copyExamQuestions` in
   `entities/learning/assessment/assessmentCopy.preview.ts`.
4. A move is not needed in this model: an exam is owned by its teacher, not by a class, so assigning it is
   the move.
5. Settled (owner, 2026-12-22): a student writes question sets for self-study on "Ôn bài"
   (`/learn/practice`), in the same text editor teachers use. A set is private to its author: no teacher
   reads it, it never reaches a gradebook, and it has no points, experience, quests or badges. Practice
   records which questions the student knows (by prompt) and race scores; the page shows a question map,
   the questions missed most, the best race against the previous one, and the shared study streak, which
   own-set practice now keeps too. Released papers to replay moved from the flashcard home to this page.
   Built in `entities/learning/selfStudy/` and `features/learning/learner/practice/`; the editor is
   `features/learning/shared/examText/ExamTextWorkspace.tsx`, wrapped by the teacher's builder.
   Copying between different banks stays open.

### C10 Take an exam from a link (owner, 2026-12-20; built in the mock)

Today "Chia sẻ đường dẫn làm bài" copies the teacher's own round page (`/studio/assessment-sessions/<id>`),
which a student cannot open, and a student reaches a round only as a member of the assigned class.

1. **Teacher, round page:** "Share link" gives a short public link (`/t/<code>`) and a QR code; the
   link can be turned off or replaced.
2. **Anyone with the link:** opens the round's start page and takes the exam right there, inside its
   window and attempt limit. Who may take it is the open decision below.
3. Hand-ins from the link land in the same round: graded, released and counted like a class's.
4. **Who may take it (owner, 2026-12-20): anyone with the link.** A signed-in person takes it at
   once (joining no class); a guest enters a name, and an email only to receive the result. The
   teacher sees guests marked as such in the round's hand-ins.

**Built (mock).** Each round has `link: { code, enabled }` (6-char code from the invite alphabet, off by
default); the share dialog switches it on or off, copies `/<locale>/t/<code>`, shows the QR (the repo
already has `qrcode-generator`) and replaces the code (the old one finds nothing). The public page
`/t/[code]` lives in `(site)`, outside the protected areas: unknown or off code gives "not found", before
the window or after closing says so with the time, otherwise the taker starts. A signed-in person is
seated as themself without joining the class; a guest types a name (email optional, kept on the
hand-in only, nothing is sent) and gets a guest id kept in this browser for that link. A link taker is a
round participant with `via` = `link` or `guest`, so attempt limits, the window, grading and release run
through the same runtime and show in the round's hand-ins with a "Qua link" or "Khách" badge. After
release the guest sees the result again on the same device. Store version 16.

## 6. Screens after the change

**As built (2026-12-22, `shared/navigation/appAreas.ts`):** the two tables below are current except:
"Messages" is hidden in both areas unless `NEXT_PUBLIC_FEATURE_MESSAGING=true` (hidden until after
go-live, `df2dc69`); the learner's first group also has "Vocabulary" (`/learn/review/words`); the
self-study group is "Flashcard review" (`/learn/review`, shown as "Ôn theo flashcard"), "Ôn bài"
(`/learn/practice`) and video self-study (`/video`).

### Teaching sidebar

| Group    | Entries                                                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| —        | Home `/studio/home` · Messages `/studio/messages` (new)                                                                                |
| Teaching | My classes `/studio/cohorts` · Exams `/studio/assessments` · Video lessons `/studio/video-lessons` (new) · Students `/studio/learners` |
| Content  | Question bank `/studio/question-bank`                                                                                                  |
| —        | Activity log `/studio/activity` (the teacher's audit trail)                                                                            |

Removed:

- Assignments;
- My courses and all of `/studio/courses/*`;
- Study packs, Analytics and Certificates;
- the course exam pages `/studio/assessments/[assessmentId]` and `/preview`, and the "Course exams" tab.

### Learning sidebar (one list in mock mode; the LIVE/FIXTURE split goes)

| Group      | Entries                                                                   |
| ---------- | ------------------------------------------------------------------------- |
| —          | Home · My classes · Assignments · Results · Messages                      |
| Self-study | Flashcard review · Practice `/learn/practice` · Video self-study `/video` |

Removed:

- courses, catalog and course pages;
- progress (Results replaces it);
- achievements, notes, bookmarks, study plan, practice modes, library, workbooks, revisions, study
  packs, AI tutor, pronunciation, classroom;
- the fixture pages `/assessments/[id]/start` and `/attempts/[id]`.

Account and privacy settings stay under the avatar menu.

### Checklist for every new or reworked screen

- **Five states:** skeleton, empty with the next action, error with retry, not found, ready.
- **Header:** back link to the parent, title, one metadata line, primary action on the right.
- **Figures:** stat tiles and progress bars as on the exam pages; averages per D4.
- **Rows:** explicit grid columns; actions wrap below `sm`; check 375px and desktop with the longest
  Vietnamese copy.
- **Copy:** vi/en/zh, with the glossary in §8.

## 7. Phases

Each phase is one change, finished in this order:

1. Gates: `typecheck`, `lint`, `format:check`, `test`, `i18n:check`.
2. Walk the phase's chains (§9) as both roles, at desktop and at 375px.
3. Commit, only when the owner asks.

### P0 Bugs

| Task                                                                                                                   | Files                                                |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Teacher Messages stays in the teaching area: `/studio/messages` renders `MessagingPage` until P5                       | `appAreas.ts`, `studio.routes.ts`, new route page    |
| Students page: row grid with explicit columns; course admission rows dropped (D1)                                      | `studio/learners/*`, `learnerManagement.fixtures.ts` |
| Remove the Học/Dạy segmented switch from the top bar; switching area stays only in the avatar menu (owner, 2026-12-19) | `features/shell/AppTopBar.tsx`, `AreaSwitch`         |
| Class pages: copy, avatar overlap (done 2026-12-19)                                                                    | `studio/groups/classes/*`                            |

Done when:

- every teacher sidebar entry opens without switching area;
- the top bar has no area switch, and the avatar menu still switches area;
- the Students page has no overlap at 375px or at desktop.

### P1 One story

| Task                                                                                                              | Files                                                       |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| One identity map: auth account → member id                                                                        | `learnerPreview.constants.ts`, `mocks/auth.seed.ts`         |
| Seed Minh Anh's class with an open round, a released result and a closed round                                    | `sessionStory.fixtures.ts`                                  |
| Student home and Assignments read rounds from the store; Results list and detail (new) read attempts and releases | `learner/home`, `shared/assessment`, new `learner/results/` |
| Remove the fixture result pages and the `teaching.fixtures` assignments                                           | `app/.../assessments/*`, `entities/learning/teaching`       |

Done when C1.3 → C4.1 → C5.1 → C6 run teacher → student → teacher → student with no fixture between
the steps.

### P2 Sidebars and removal (D1, D3): Done (`2b3b8c6`)

| Task                                                                                                                    | Files                                                          |
| ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| New sidebars; no LIVE/FIXTURE split in mock mode                                                                        | `appAreas.ts`, `useNavContext.ts`, `shell/landing.ts`          |
| Secondary groups ("Self-study") are `foldable`: folded unless the current page is inside (owner, 2026-12-19)            | `appAreas.types.ts`, `shell/NavGroups.tsx` (done before P2)    |
| Delete course, study pack, workbook and student-extra routes, features, entities, fixtures and messages; budget entries | the lists in §6                                                |
| Store: drop the retired keys; build the Students page from members; bump `VERSION`                                      | `instructor.types.ts`, fixtures, `instructorPreviewStorage.ts` |

Done when:

- every sidebar entry in both areas opens a chain screen (no 404s, no inert rows);
- a grep finds no imports of the removed modules.

### P3 Video lessons (C3, C4.2, C5.2): Done (`5e0d28b`, quiz `d0206b5`; rebuilt under TL-206)

The screens are now defined by [TL-206 ui-definition.md](../TL-206/ui-definition.md) (`e7ad0be`,
`5f54fdd`, `0046190`, `e6cd5b3`, `c40a3f9`). The "Voice decision" below still holds.

**Voice decision (owner, 2026-12-21).** No pronunciation scoring and no voice upload: a shadowing
recording stays in the learner's browser only (today the in-memory `recordingCache`, TL-7), never
on the backend or R2, and nobody else hears it. The learner compares their take with the original
and rates it themself; the teacher sees only which key sentences were shadowed and the learner's
own rating, never audio. Voice scoring is not accurate enough to grade; revisit only as its own
ticket later.

Note: the end-of-lesson quiz (an attached exam) moved to P4; P3 ships the `watch`, `shadow` and `dictation` steps only.

| Task                                                                                                               | Files                      |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| Entity `entities/instructor/videoLessons/`: types, constants, fixtures, preview commands                           | new                        |
| Teacher list; create (paste link → transcript → key sentences and words → optional quiz); detail with assignments  | new `studio/videoLessons/` |
| Assign dialog; student view reusing the `VideoStudyPage` parts with a lesson source next to the pasted-link source | `learner/video/*`          |
| `videoProgress` writes; completion shown on the lesson and class pages                                             | as above                   |

Done when one walk takes a lesson from link → assignment → student completion → teacher figures.

### P4 Results and review (C5.3, C6.4, C7): Done (`d0206b5`, `d02a3c3`, `bd666a5`; teacher home `a70196b`)

Released papers to replay and their games now live on `/learn/practice` (`e8d1b36`), not on the
flashcard home. The teacher home (C7) shows papers to grade, live rounds, running video lessons,
overdue students, the rounds needing attention and the classes.

| Task                                                                                                                | Files                                         |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Student results list and detail with feedback, per release rules                                                    | `learner/results/`                            |
| Review: due flashcards, words saved from video lessons, released papers to reread, games from released exams (done) | `learner/review/`                             |
| Teacher student page: rounds and lessons across classes (done)                                                      | `studio/learners/InstructorLearnerDetail.tsx` |

### P5 Messages and notifications (C8): Done except two items

Built: inbox bell and page (`940f558`), admin notices (`a930fd7`), messages (`7c58e04`, then hidden by
flag in `df2dc69`), reminders (`df2dc69`, `545ba0a`), first walk (`walkthrough.md`). Not built: admin
user filters by role and date (the page still filters by text, status and type only; needs backend
parameters), and admin notice filters wait on the backend list parameters (§10).

| Task                                                                                                                                                                                                                                                                             | Files                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `conversations` in the store; teacher and student message pages over it (done: class thread per class with members from the roster, 1:1 threads teacher to student, read marks per person, `newMessage` bell items and the sidebar dot from unread, thread deep link `?thread=`) | `features/messaging`, store               |
| Bell and popover in `AppTopBar`; restyled `/notifications`; chain events write `notifications`                                                                                                                                                                                   | `features/shell`, `features/notification` |
| `/admin/notifications` as notice management: filters, paging, compose, publish, archive (done: `AdminNoticesPage`; Edit on draft and posted, Post on draft and archived, Archive on posted, as the backend allows; compose offers Info and Warning only)                         | `features/admin`, `features/notification` |
| Admin users: filters for role and created / last sign-in date range (needs the backend params below)                                                                                                                                                                             | `features/admin/users`                    |
| Full walk of C1–C8 as both roles, recorded in `walkthrough.md` here (steps, outcome, screenshots named)                                                                                                                                                                          | this folder                               |

### P6 Exam page, local times, walk bugs (D6, D9; noted 2026-12-20)

Four parts, in this order and one at a time (P6.1 first, owner 2026-12-20): all of them touch the
exam runtime and the results views. Each part ends with the web gate (AGENTS.md "Commands") and a browser check on the mock
server; no route may fail `budget:check`, and `--update` is not run. Bump
`INSTRUCTOR_PREVIEW_STORAGE.VERSION` (16 today) whenever the model or a fixture changes.

#### P6.1 Attempt record for the teacher (first; owner 2026-12-20) — done 2026-12-20

Today the teacher sees only the score, answers, state, hand-in time and the "Khách"/"Qua link"
badge. No attempt stores device, network or leaves. This part records them on the **current**
inline runtime (no new page yet) and shows them to the teacher; P6.2 then moves answering to the
full-screen page and reuses the same record.

| Task                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Files                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Attempt record in the store: `startedAt`, `submittedAt` (exist), `submitKind` (`manual`, `time-up`, `leave-limit`), `client` at start and at hand-in (`browser`, `os`, `deviceType` parsed from `navigator.userAgent` into a short label, never the raw string), `network` at start and at hand-in (`ipMasked`, `ipChanged`), `integrityEvents` (below). Constants for every kind. In the mock the IP comes from a fixed sample range `203.0.113.0/24` per taker; the real value is set by the backend from the request, never by the client. | `entities/learning/assessment/assessmentRuntime.{types,constants,preview}.ts` |
| Leave/return record on the current runtime: hook `useExamFocusRecord.ts` (spec in P6.2: `visibilitychange`, window `blur`/`focus`, `fullscreenchange`; merged signals; client event id; stops at hand-in), mounted while an attempt is active in `LearnerAssessmentRuntime.tsx`. Taker warning toast and count as in P6.2.                                                                                                                                                                                                                    | `shared/assessment/`                                                          |
| Flags derived in a selector, not stored: `leftCount`, `secondsAway`, `fullScreenExits`, `deviceChanged` (client label differs start vs hand-in), `networkChanged` (`ipChanged`).                                                                                                                                                                                                                                                                                                                                                              | `assessmentRuntime.selectors.ts`                                              |
| Teacher, in grading (`studio/grading/AssessmentAttemptReview.tsx`): a section "Thông tin lượt làm" — start, hand-in, time taken, how it was handed in, device and browser, IP (masked), leave count and time away, then a timeline (time, kind, time away).                                                                                                                                                                                                                                                                                   | listed, i18n `instructor`                                                     |
| Teacher, in lists (`hub/ResultsRoster.tsx`, `results/SessionResults.tsx`, `participants/SessionParticipants*`): small flags only when there is something to see: "Rời {n} lần", "Đổi thiết bị", "Đổi mạng", "Tự nộp". A filter "Cần xem kỹ" shows hand-ins with any flag.                                                                                                                                                                                                                                                                     | listed                                                                        |
| Seed: two or three fixture hand-ins with leaves, one device change, one auto hand-in, so the screens are not empty after "Đặt lại dữ liệu mẫu".                                                                                                                                                                                                                                                                                                                                                                                               | `classroomStory.fixtures.ts`                                                  |

**IP (default until the owner decides otherwise):** the teacher sees a masked IP
(`203.0.113.xxx`) and the "Đổi mạng" flag; the full IP is kept for admins only. Guests taking an
exam from a link are told on the start screen that device, network and leaves are recorded.

Done when: as Minh Anh start a round, switch tab twice, hand in; as Lan Chi the row shows "Rời 2
lần", grading shows the section with device, masked IP and the timeline; the seeded hand-ins show
"Đổi thiết bị" and "Tự nộp"; "Cần xem kỹ" filters them; 375 px has no horizontal scroll.

#### P6.2 Full-screen exam page with a leave/return record (D9) — done 2026-12-20

Built beyond the table below: a question box beside the paper (answered, flagged, the page in view;
a box opens the page that holds its question), five questions per page, the taker's own flags
(kept in the tab only), whole-row answer cards, and a hand-in confirmation that counts unanswered
and flagged questions. The teacher opens each student's paper from the round's results
(`/studio/assessment-sessions/{round}/papers/{attempt}`) and scores a written answer in place.
The exam frame wraps the two take pages, not a route-group layout: a layout's client code is
counted for every sibling route under `(protected)`. Open: the time-up hand-in and the clock after
a reload (next), and real full screen on a device.

Today the attempt is answered inline on the assignment page
(`learner/assignments/AssignmentDetail.tsx` renders `shared/assessment/LearnerAssessmentRuntime.tsx`
inside the learner shell), and on `/t/[code]` (`features/examLink/pages/ExamLinkBody.tsx`).

| Task                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Files                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route `/learn/assignments/[roundId]/take` (constant in `learning.routes.ts`) placed so it renders **no** app shell: a route group with its own layout under `(protected)` that keeps auth but skips `(learner)/layout.tsx`; read `node_modules/next/dist/docs/` on route groups and layouts first. The link taker gets the same page at `/t/[code]/take` under `(site)`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `app/[locale]/(protected)/(exam)/…`, `app/[locale]/(site)/t/[code]/take/page.tsx`                                                                                                                              |
| One feature component `features/learning/shared/assessment/ExamTakingPage.tsx`: header with exam title, timer (remaining time from the attempt), answered / total, "Nộp bài"; body = the existing runtime question list. The assignment page and `/t/[code]` keep the summary, start button and past attempts, and "Bắt đầu làm bài" / "Làm tiếp" navigate to `…/take`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `shared/assessment/`, `AssignmentDetail.tsx`, `ExamLinkBody.tsx`                                                                                                                                               |
| Full screen: request it in the click handler of "Bắt đầu làm bài" / "Làm tiếp" (browsers allow it only from a user gesture); on the page, a bar "Bật toàn màn hình" when not in full screen and the round requires it. iPhone Safari has no element full screen: hide the bar there (feature-detect `document.fullscreenEnabled`), keep the record.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `ExamTakingPage.tsx`, hook `useExamFocusRecord.ts`                                                                                                                                                             |
| Leave/return record (built in P6.1; here it moves to the full-screen page), subscribed in one hook (an effect is right here: these are browser events): `visibilitychange` (hidden → leave, visible → return), window `blur` / `focus`, `fullscreenchange` (left full screen). One leave = from the first signal to the return, merged when several signals fire together (blur + hidden). Each event: kind (`tab-hidden`, `window-blur`, `fullscreen-exit`), `leftAt`, `returnedAt` (UTC instants), seconds away. Stop recording on hand-in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `useExamFocusRecord.ts`, entity below                                                                                                                                                                          |
| Store: `integrityEvents` on the attempt, appended by a runtime command (`RECORD_LEAVE`) with a client event id so a replay does not double count; constants for the kinds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `entities/learning/assessment/assessmentRuntime.{types,constants,preview}.ts`                                                                                                                                  |
| Warning to the taker after each return: a toast "Bạn đã rời bài {count} lần. Giáo viên sẽ thấy số lần này." and the count in the header.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `ExamTakingPage.tsx`, i18n `learnerRounds`                                                                                                                                                                     |
| Round settings, section "Bảo mật": switch "Bắt buộc toàn màn hình" (default off) and "Tự nộp bài sau … lần rời" (off, or a number 1–10). Stored in `SessionSettings` (`requireFullScreen`, `autoSubmitAfterLeaves: number \| null`). When the count reaches the limit the runtime hands the paper in with what is answered, and the taker sees why.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `entities/instructor/sessions/assessmentSession.{types,defaults,constants}.ts`, `studio/sessions/SessionSettingsForm.tsx`                                                                                      |
| Shuffling (owner, 2026-12-21): round settings "Đảo thứ tự câu hỏi" and "Đảo thứ tự đáp án" (both default off; apply only to attempts that start after saving). The order is chosen once when the attempt starts and stored on it (`questionOrder`, `optionOrder`; `null` = paper order), from a seed made of the attempt id, so a reload keeps it and students differ. With groups (`groupId`) the questions of a group keep their order (a passage's gaps stay 1, 2, 3; owner review 2026-12-21), questions outside any group are shuffled, and `groupOrder` keeps the groups, shuffles all, or shuffles within a skill; only single- and multiple-choice options move. Answers are stored by option id, so grading is unaffected. The exam page, the released result and the teacher's paper show the student's order; the teacher's paper also shows "Đề đã đảo" and each question's number in the original paper. The sample "English reading · passages" round (three passages, each a group with a skill, `groupOrder` = all) is the one to try group shuffling on; `bySet` swaps only groups of the same skill. On a released result the student also sees the lettered choices in the order they saw them, their pick marked, and the correct answer only when the round's answers channel is released (and not hidden for a wrong answer). | `entities/learning/assessment/attemptOrder.{constants,selectors,preview}.ts`, `assessmentRuntime.{preview,selectors}.ts`, `studio/results/StudentPaperPage.tsx`, `studio/sessions/settings/DeliveryFields.tsx` |
| Teacher side: leave count on each hand-in row (`hub/ResultsRoster.tsx`, `results/SessionResults.tsx`, `participants/SessionParticipants*`) and a timeline (time, kind, time away) in grading (`studio/grading/AssessmentAttemptReview.tsx`). Zero leaves shows nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | listed                                                                                                                                                                                                         |

Done when: as Minh Anh, start a round → the page has no sidebar or top bar and asks for full
screen; switching tab twice shows the warning with 2; hand in; as Lan Chi the hand-in shows 2
leaves and the timeline; with "Tự nộp bài sau 2 lần rời" on, the second leave hands the paper in.
The same works on `/t/<code>/take` as a guest. 375 px: no horizontal scroll on the exam page.

#### P6.3 Times shown in the viewer's local zone (D6) — done 2026-12-20

Built differently from the table in one place: instead of a hook in every caller, the formatters
default to `viewerTimeZone()`, which the composition root (`useViewerTimeZoneRoot` in `Providers`)
sets before its children render: the app zone on the server and during hydration, then the
browser's, with the tree keyed on the zone so a viewer outside it sees every time redrawn once.
Server Components still format in `APP_TIME_ZONE`. Checked with Playwright `timezoneId`: a round
08:00–22:00 Hà Nội reads 02:00–16:00 in `Europe/Berlin`, unchanged in `Asia/Ho_Chi_Minh`, no
hydration warning. Store VERSION 19.

| Task                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Files                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `shared/lib/format.ts`: the default zone of `formatDate`, `formatDateTime`, `formatTime`, `dayKey` becomes the viewer's zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`) on the client; `APP_TIME_ZONE` stays only as the server-render fallback. To avoid hydration mismatches, client components read the zone from one hook `shared/hooks/useViewerTimeZone.ts` (`useSyncExternalStore` with the server snapshot `APP_TIME_ZONE`) and pass it to the formatters; server components keep `APP_TIME_ZONE`. | `format.ts`, new hook, callers                                                                                       |
| Wall-clock inputs: `shared/lib/wallClock.ts` `appWallClockToUtc` / `toAppWallClock` convert with the viewer's zone (rename to `localWallClockToUtc` / `toLocalWallClock`; update all callers, no aliases). The zone's offset comes from `Intl`, not from the fixed `APP_UTC_OFFSET`, so a zone with summer time works.                                                                                                                                                                                               | `wallClock.ts`, `SessionSettingsForm.tsx`, `AssignVideoDialog.tsx`                                                   |
| Remove the stored zones added on 2026-12-20: `SessionSettings.timezone` and `SESSION_TIMEZONE` (and the preflight check on it in `assessmentSession.selectors.ts`, the label in `SessionSettingsPreview.tsx`), `VideoAssignment.timeZone` and the command's `timeZone`.                                                                                                                                                                                                                                              | `entities/instructor/sessions/*`, `entities/instructor/videoLessons/*`, `studio/sessions/SessionSettingsPreview.tsx` |
| Keep: the video learner's `timeZone` setting on the backend (`LearnerTimeZoneSync.tsx`): it decides where a study day starts for streaks and reviews, it is not a stored time.                                                                                                                                                                                                                                                                                                                                       | —                                                                                                                    |
| Every stored time in the store and fixtures stays a UTC `Z` instant (already true).                                                                                                                                                                                                                                                                                                                                                                                                                                  | —                                                                                                                    |

Done when: with the browser zone set to `Asia/Ho_Chi_Minh` nothing on screen changes; with it set
to `Europe/Berlin` (Playwright `timezoneId` or the OS) a round due at 22:00 Hà Nội shows 16:00, and a
time typed in the form is saved as the right UTC instant; no hydration warning in the console.

#### P6.4 Walk bugs (`walkthrough.md`): fixes done (`bf5e1ba`; later walk fixes `06672b0`)

Fixes done 2026-12-20; the phase closes after the second walk below. Built differently: the owner's link page is a read-only preview (header, availability, banner and a button to the round), not a question list; the released state is a badge from a new selector `participantReleasedAt`. Left open: admin review wording ("duyệt") and the admin/messaging simulation controls. Still to do: the second walk (§9), recorded in `walkthrough.md`.

| Bug                    | Fix                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Files                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 6 Raw ids on screen    | Student receipt (`importFirst.receipt` "Biên nhận nộp bài: {id}" in `LearnerAssessmentRuntime.tsx`) shows "Đã nộp lúc {time} · lượt {n}" instead; teacher results rows (`results/SessionResults.tsx` line with `p.attemptIds`) show "Lượt {n} · nộp {time}". Ids stay in `key`/`href` only.                                                                                                                                                                                                                                                                                                                                   | listed, i18n                                                             |
| 7 Grading confirmation | `studio/grading/ConfirmGradeDialog.tsx`: the first grade of a hand-in needs neither the tick box nor a reason, only the review of the score; a change to an existing grade keeps the reason (it is the audit trail).                                                                                                                                                                                                                                                                                                                                                                                                          | listed                                                                   |
| 9 No "released" state  | The teacher's result row shows "Đã công bố {time}" after release, "Chưa công bố" before, from `session.releases`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `results/SessionResults.tsx`, `hub/ResultsRoster.tsx`                    |
| 2, 8 Wording           | Teacher- and student-facing Vietnamese copy: remove "mô phỏng"/"mock" (41); replace by context "Nhóm học"/"Tất cả nhóm" → "Lớp"/"Tất cả lớp", "giảng viên" → "giáo viên", "kỳ thi" / "bài kiểm tra" (meaning an exam) → "đề thi", "duyệt" (meaning approve) → "chấp nhận"/"xác nhận", "người tham gia" → "học sinh" or "người làm bài", "Lớp cá nhân" → "Lớp", "Tham chiếu" → drop or "mã"; default exam name "Bài kiểm tra mới" → "Đề thi mới". Do **not** touch "trình duyệt" (browser), "phiên bản" (version), retired course screens' keys that are no longer rendered. en/zh: the matching terms (class, teacher, exam). | `src/i18n/messages/*/`                                                   |
| C10 a                  | The round's own teacher opening `/t/<code>` gets a preview (no participant, no attempt; a banner "Bạn đang xem thử đề của mình").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `features/examLink/`, `entities/learning/assessment/examLink.preview.ts` |
| C10 b                  | Guests with the same name: rows show the email when there is one, else the hand-in time.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `participants/ParticipantViaBadge.tsx` and the rows above                |
| 12 Accessibility       | The answer choices in the runtime are real `checkbox`/`radio` inputs (Astryx `Checkbox`/`Radio`) with labels, reachable by keyboard; the score field in grading has its label.                                                                                                                                                                                                                                                                                                                                                                                                                                                | `LearnerAssessmentRuntime.tsx`, `SubmissionGradingEditor.tsx`            |

Done when: the walk script (§9) runs again with none of these showing, recorded as a second walk in
`walkthrough.md`.

### P7 Review, rebuilt (owner, 2026-12-20): Done (`c778e07`, `3de85f9`, and on the TL-215 branch)

Changed after this text was written: exam key terms were removed (`6d7f0ba`), so every "key terms"
sentence below is superseded; word cards are grouped by topic (`99262f7`, TL-206 `word-topics.md`);
sentence cards and their settings were added (`8bd79e0`, TL-215); the "Ôn đề đã làm" tab moved to
`/learn/practice` (`e8d1b36`); the area is named "Ôn theo flashcard" (`88d27f3`).

**Why.** `/learn/review` puts the overview, the card session, the history and the exam games on one
page. The card is answered inline next to the side panel; the history is the last few rating logs;
due dates come from fixed intervals (`RECALL_INTERVAL_MINUTES`: 10 min, 1, 3, 7 days) with no card
state, so a card answered "Dễ" ten times is still due every 7 days. Nothing caps a day's work, and
nothing scales past a few dozen words: there is no word list, search, paging or per-card history.
The screenshots also show a mismatch: the card asks "passions" while the history lists "passion".

**Shape.** Three places, each with one job:

| Place          | Route                                                 | Job                                                                                      |
| -------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Review home    | `/learn/review`                                       | What to do today, how it is going, where the cards come from. No card is answered here.  |
| Review session | `/learn/review/session` (`?deck=`)                    | One card at a time, full screen, no app shell (same route group as the exam page, P6.2). |
| Word list      | `/learn/review/words`, `/learn/review/words/[cardId]` | Every card: search, filter, sort, paging, bulk actions; one card's details and history.  |

Exam games and released papers to reread move to their own tab on the home ("Ôn đề đã làm"),
not under the card session.

#### P7.1 Card model and scheduler (entity first)

**Done 2026-12-21.** Built in `entities/learning/review/` with `ts-fsrs` 6.0.1 (FSRS-6, no fuzz so the interval on a button is the one applied; about 12 KiB gzip, loaded only by the session route). The cards and log rows live in the instructor preview store (`reviewCards`, `reviewLogs`, store version 20) next to the lessons; the old per-word fixed-interval review and `library/flashcard.*` are gone. The mock computes the next schedule in the session and sends it with the answer, because the scheduler must stay out of the home chunk; the backend will schedule itself (TL-184). The lemma rule is a plain English plural rule. Saving a word in a video lesson creates or joins the card; the self-study `SavedWord` list is not connected yet. Fixtures: 60 cards for Minh Anh (new 12, learning 6, relearning 4, review 34, suspended 4; two buried) with 279 answers over 90 days. `reviewsByDay` and `dueByDay` serve the calendar.

| Task                                                                                                                                                                                                                                                                                                                                                                                               | Files                                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Card state per learner and card: `state` (`new`, `learning`, `review`, `relearning`, `suspended`), `due` (UTC), `stability`, `difficulty`, `reps`, `lapses`, `lastReviewedAt`, `learningStep`. A review log row per answer keeps `state` before, rating, `elapsedDays`, `scheduledDays`, duration (ms), `clientReviewId` (idempotent), `algorithmVersion`.                                         | `entities/learning/review/` (new capability folder: `review.types.ts`, `review.constants.ts`, `reviewScheduler.ts`, `review.preview.ts`, `review.selectors.ts`); move the recall parts out of `library/flashcard.*` and update every caller |
| Scheduler: FSRS (D10) through `ts-fsrs` (MIT, no runtime dependencies; check its size against the budget before adding, and load it only in the session chunk). Learning steps 1 min and 10 min, relearning 10 min, target retention 0.9, maximum interval 365 days. Each rating button shows the next interval before the press ("Lại · 1 phút", "Khó · 6 phút", "Được · 1 ngày", "Dễ · 4 ngày"). | `reviewScheduler.ts`                                                                                                                                                                                                                        |
| Day limits: new cards per day 10, reviews per day 100 (learner settings, D10). The study day starts at 04:00 in the viewer's zone (D6), so a session after midnight still counts for the evening.                                                                                                                                                                                                  | `review.constants.ts`, `review.selectors.ts`                                                                                                                                                                                                |
| Queue for a session: due learning cards first (by due time), then due reviews (most overdue first), then new cards up to what is left of today's limit, mixed one new after every few reviews. A session is a batch of at most 20 cards; "Ôn tiếp" starts the next batch.                                                                                                                          | `review.selectors.ts`                                                                                                                                                                                                                       |
| One card per word: the saved form and its base form are kept (`surface`, `lemma`); saving "passions" when "passion" exists adds the sentence to the existing card instead of a second card.                                                                                                                                                                                                        | `review.preview.ts`, the video save command                                                                                                                                                                                                 |
| Undo the last answer in a session (restores the card and deletes the log row). Suspend, bury until tomorrow, reset to new, delete.                                                                                                                                                                                                                                                                 | `review.preview.ts`                                                                                                                                                                                                                         |
| Fixtures: 60 cards across 3 video lessons and saved words, in every state, with 90 days of logs, so the home, the forecast and the word list are not empty. Bump the store VERSION.                                                                                                                                                                                                                | `review.fixtures.ts`                                                                                                                                                                                                                        |

#### P7.2 Review home `/learn/review`

**Done 2026-12-21.** The home is the header (with "Hướng dẫn" and "Từ của tôi") and one lazy chunk holding Today, the two tabs, progress, decks, the calendar and the forecast; "Ôn đề đã làm" loads the exam games only when opened. The calendar opens a day in a side drawer and moves with the arrow keys; "Học thêm từ mới" opens a session of new words beyond today's limit (`?more=new`). Built differently: the forecast and the stacked bar are plain token-coloured HTML with a text summary instead of a chart library, and the review route's first load is 509.7 KiB against a 502.9 KiB budget that the learner shell alone (`/learn/classes`, 506.0 KiB) already exceeds on main, so that budget needs ratcheting in its own change. Exam key terms (round 3) are built: a teacher keeps them on the exam itself (`StandaloneAssessment.keyTerms`, each with an id and a revision; editing them makes no new exam revision) in "Từ khoá của đề" on the exam page, and a student whose result is published sees them on the result page and chooses to add them with one button, never automatically. Each term becomes a card in the deck whose id is the exam id, titled "Đề: {title}", unless its base form already has a card: then it joins that card as another source (same rule as saving a word in a video), and terms the teacher adds later offer the button again for just the new ones. An exam's deck is the cards that have a source from that exam (a card sits in its home deck and in each such exam deck), so "Ôn bộ này" works even when every term joined an existing card; the learner's result is found by member id or account id in one selector (`releasedExamResult`).

| Block              | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Today              | One main card: "Hôm nay: {due} thẻ cần ôn · {new} từ mới · khoảng {minutes} phút" (minutes from the learner's median answer time), the button "Bắt đầu ôn", and when nothing is due: when the next card is due and "Học thêm từ mới" if new cards remain.                                                                                                                                                                                                                                                                                              |
| Progress           | Streak (days with at least one review), retention over 30 days (share of "Được"/"Dễ" on review cards), cards by state as one stacked bar (new, learning, young, mature, suspended), and a 12-week activity heatmap.                                                                                                                                                                                                                                                                                                                                    |
| Forecast           | Bar chart of cards due over the next 14 days (with today's overdue on the first bar), so the learner sees the load coming. Follows the repo's chart rules (tokens, accessible labels).                                                                                                                                                                                                                                                                                                                                                                 |
| Calendar (Lịch ôn) | A month view on the review home. Past days show how many cards were reviewed (shade by count, tooltip with the rating split and minutes), today is marked, future days show how many cards fall due; arrows change month. Pressing a day opens that day's list in a side panel or sheet (past: the answers given; future: the cards due). It replaces the 12-week heatmap and sits next to the 14-day forecast. Keyboard reachable, accessible labels, 375 px. Data: `reviewsByDay` and `dueByDay` in `review.selectors.ts` (study days, 04:00 start). |
| Decks              | Where cards come from: each video lesson, "Từ tự lưu". Per deck: due, new, total, "Ôn bộ này" (`/learn/review/session?deck=`). Paged.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Ôn đề đã làm (tab) | The current exam games and papers to reread (`ExamGames`, `ExamsToRevisit`), unchanged in behaviour.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

Five screen states for every block. 375 px: one column, the Today card first.

#### P7.3 Review session `/learn/review/session`

**Done 2026-12-21.** `/learn/review/session` (optional `?deck=`) sits in the `(exam)` group with `ExamFrame` in the page; the home has a "Bắt đầu ôn" button into it. Audio uses the browser's voice through `shared/lib/speech.ts` (owner decision; server audio replaces it later). Cards in learning come back at the end of the same batch, so one batch can take more than 20 answers; the progress counts distinct cards of the batch ("3 / 20", with a "Lặp lại n" counter for repeats), so a card rated "Lại" never grows the total. Round 2: "Xem trong video" now seeks: the lesson page reads `?t=<seconds>` once when its player is ready (new, the video page took no start time before) and the deck picker is the home's deck list. Left open: the typed answer is checked only on meaning → word cards.

| Task           | Detail                                                                                                                                                                                                                                                                                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout         | No app shell: top bar with "Thoát" (asks to confirm only if an answer was given), progress "{done} / {total}" as a thin bar, counters new / learning / review; the card in the middle at reading width; the rating row fixed at the bottom on phones.                                                                                                               |
| Card faces     | Front: the word (or, for a listening card, the audio clip of the sentence from the video segment); back: meaning, part of speech, the sentence it was saved from with the word highlighted, "Nghe" (sentence audio), "Xem trong video" (jumps to the segment). Card kinds: word → meaning, meaning → word, listening, sentence gap (cloze from the saved sentence). |
| Answering      | "Xem đáp án" (Space), then four ratings (1–4) with their next interval. Optional typed answer for meaning → word, checked ignoring case and accents, then the learner still rates. Undo (Z).                                                                                                                                                                        |
| End of a batch | Summary: cards done, again count, time spent, retention of this batch, next due time, streak kept; buttons "Ôn tiếp" (next batch, if any is due) and "Về trang Ôn theo flashcard".                                                                                                                                                                                  |
| Motion         | Card flip and slide within the motion tokens; respects reduced motion.                                                                                                                                                                                                                                                                                              |

#### P7.4 Word list `/learn/review/words`

**Done 2026-12-21.** `/learn/review/words` (table from the tablet width, rows on phones, numbered pages of 10, search ignoring accents, filters, sort, tick rows, bulk suspend / resume / reset / move to deck / delete with the count in the confirm) and `/learn/review/words/[cardId]` (faces, meaning and note you can edit, sentences with "Xem trong video", answers per day, interval chart, history). Both routes load a thin shell and fetch their table, forms and charts next, so their first load stays near the shell's. Left open: "select all" selects every match across pages but there is no "select all in this deck" shortcut, and the interval chart shows only the last 24 answers.

| Task      | Detail                                                                                                                                                                                                                                                                                                               |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| List      | Table on desktop, rows on phones: word, meaning, deck, state, due, interval, lapses. Search (word or meaning), filters state / deck / "hay quên" (lapses ≥ 3), sort by due / added / lapses, numbered paging (owner prefers pages to "load more").                                                                   |
| Bulk      | Select rows → suspend, resume, reset, move to deck, delete (confirm with count).                                                                                                                                                                                                                                     |
| Card page | Faces as in the session, edit meaning and note, the sentence(s) it was saved from, and its history: each answer (time, rating, interval after) and a small chart of the interval over time. The history shows the same per-day marks (answers per day, shaded by count) for that one card as the home calendar does. |

#### P7.5 First visit guide

**Done 2026-12-21.** `ui/feedback/GuideTour` (modal `<dialog>`: focus trap, Esc, scrim with a hole around the target, callout, "Tiếp" / "Quay lại" / "Bỏ qua", step count) takes all text through props; the Review home uses it with four steps. Seen state is `reviewGuideSeen` in the store (version 21), set when the tour is closed by any route. A learner with no cards sees all four steps written out under the tabs with "Mở bài học video" (the plan said 3 steps; the tour has 4, so the empty state shows 4).

A short guide the first time a learner opens Review (and again from "Hướng dẫn" in the page
header): 4 steps as anchored callouts over the real page, each with "Tiếp" / "Bỏ qua" and a step
count: (1) save a word while watching a video, (2) Today tells you what to do and how long,
(3) in a session, rate honestly — the next interval is on each button, (4) the word list holds
everything you saved. Seen state per user (store now, backend setting later). This is one tour of P8; it is built as one
reusable `ui/` guide component (callout, scrim, focus trap, Esc to close), since the teacher
studio will need the same; it takes translated text through props. Empty home (no cards yet): the
same 3 steps as an empty state with "Mở bài học video".

Done when (whole P7): with the fixtures, the home shows today's work, forecast and decks; a
session of 20 cards runs by keyboard and touch with intervals on the buttons, undo works, and the
summary is right; ratings move cards between states and the home numbers change; the word list
pages, filters and bulk-suspends 60 cards; saving "passions" adds to "passion"; the guide shows
once; 375 px has no horizontal scroll; budget passes without `--update`.

**Open after P7 (owner, 2026-12-21).**

- Exam key terms were removed on 2026-12-21: most subjects do not need them, so exams no longer make review decks.
- Bundle budget: `/learn/review`, `/learn/results/[attemptId]` and the round settings page are at "warning" (not failing). The learner shell alone is already over the old review budget. Ratchet `scripts/budget.json` with `npm run budget:check -- --update` in its own change, after a clean build, and say why in that commit.

Backend: TL-184 (Review today) and TL-182 carry the card state, log and limits; TL-184 is updated to FSRS (D10).

### P8 Introduction for new users (owner, 2026-12-20): built except the videos (TL-214)

Status on 2026-12-22:

- The getting-started card shipped in `d947cd6`.
- Built on 2026-12-22 (uncommitted):
  - a welcome per area, shown once per user: the teacher welcome on the first visit to `/studio`, the
    student welcome on the first visit to `/learn`;
  - a guided tour per area on the real pages; steps with no data are left out;
  - "Hướng dẫn" in the account menu runs the current area's tour;
  - "Xem cách làm" links from the empty states and the getting-started cards.
- The introduction videos are in (TL-214): learning from a video link on the public home page and in the learner's welcome, and the class and exam chain for teachers.
  The account menu's "Guide" reopens the welcome, where the tour starts. The films have music and no
  narration, play only on a click, and have their steps written out in `onboarding.video` of the messages.
  `scripts/onboarding/build.sh` records them again from a release build against a fresh backend, not from
  the mock: the mock's screens are not the released ones. Files in `public/onboarding/`.

Reference the owner sent: a two-minute product video (an agent-browser tool shared in a developer
group). What works in it, and what we take: it opens on one sentence of value, then shows the real
product doing one real task from start to end; the camera zooms into the part that matters; a
callout bubble points at the control with the key words in the brand colour ("… works alongside
you, in its own Space"); short captions carry the story; nothing is a fake diagram. We take the
technique, not the product or its look.

| Part                     | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Where                                                                  |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Welcome on first sign-in | A one-screen welcome per role, before the first page: one sentence of value, a 60–90 s video of that role's chain, and two buttons "Xem hướng dẫn nhanh" (starts the tour) and "Để sau". Seen state per user.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `features/onboarding/` (new feature), shown from the app shell once    |
| Role videos              | Teacher: create a class → invite code → write an exam → assign → grade and release (C1, C2, C5, C6). Student: join with a code → take the exam → see the result → review words (C2, C5, C7, P7). Built as in the next row, in English only (owner, 2026-12-20). Hosted as static files, lazy-loaded, with a poster image; no autoplay with sound.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `public/onboarding/`, a script note in this folder on how to re-record |
| How the videos are made  | No screen recorder and no hand editing, so a video is rebuilt whenever the UI changes. (1) A Playwright script per role walks the chain on the mock (reset sample data, fixed clock, 1440×900 at `deviceScaleFactor: 2`, locale `en`) and at each step saves a sharp screenshot plus a manifest entry: step id, the target element's box, the cursor path, the caption key, and typed text if any. Playwright's own `recordVideo` is not used: its fixed low bitrate blurs text. (2) A Remotion composition (React, same stack) turns the manifest into the film: zoom and pan to the target box, an animated cursor with a click ripple, typing played letter by letter, the callout bubble with highlighted words, captions from the i18n files. (3) It renders one English film per role as H.264 MP4 and WebM, plus a poster; the welcome screen shows it in every locale. The same screenshots and boxes feed the guided tour's preview images. Scripts live in `scripts/onboarding/`, outside the app bundle; check Remotion's licence for the team size before adding it. | `scripts/onboarding/`, output in `public/onboarding/`                  |
| Guided tour              | The same steps as anchored callouts over the real pages (the `ui/` guide component from P7.5): highlight the control, one sentence, "Tiếp" / "Bỏ qua", step count; the tour moves between pages when a step needs it. Reopen from the account menu ("Hướng dẫn").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `features/onboarding/tours/`, `ui/guide/`                              |
| Empty states             | Every empty first screen (no class, no exam, no saved word, no result) says the one next step and links to that step of the tour.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | the existing pages                                                     |
| Public landing           | The same videos on the marketing home, above the fold for "Giáo viên" and "Học sinh".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `features/home/`                                                       |

Done when: a new teacher and a new student each see the welcome once, can watch the video at
375 px and on desktop, can run the tour end to end on the sample data, and can reopen it later;
the tour never covers the control it points at; Esc closes it; budget passes (videos are not in
the JS bundle).

## 8. Glossary

| vi                    | en                     | Do not use         |
| --------------------- | ---------------------- | ------------------ |
| lớp                   | class                  | nhóm học, cohort   |
| học sinh              | student                | học viên           |
| đề thi                | exam                   | bài kiểm tra       |
| đề đã giao            | round                  | lần giao đề, phiên |
| bài học video         | video lesson           | —                  |
| giao đề, giao bài     | assign                 | —                  |
| bài làm               | hand-in, attempt       | —                  |
| chấm, công bố kết quả | grade, release results | duyệt, phát hành   |
| mã mời                | invite code            | tham chiếu         |

## 9. Walk script (end of every phase, for the chains it touches)

1. Reset the sample data (footer button).
2. As Lan Chi: create a class, invite, copy the code.
3. As Minh Anh: join with the code.
4. As Lan Chi: assign an exam round to the class, and from P3 a video lesson too.
5. As Minh Anh: find it under To do, do it, and hand in.
6. As Lan Chi: check that the hand-in shows on the round, class and exam pages; grade the essay;
   release the results.
7. As Minh Anh: see the result, the feedback and the review games.
8. From P5: the bell shows each event to the right person.

Record any step that does not happen as described as a bug in this folder's README.

## 10. Feature → backend

The backend order, data and tickets are now kept in trellis-backend
`docs/tasks/TL-207/backend-integration-roadmap.md`. This table is the list of gaps only.

| Feature                                                   | Backend has                                                                | Backend missing                                                                                                                                                                                                                      |
| --------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Accounts and sign-in                                      | identity (users, sessions)                                                 | —                                                                                                                                                                                                                                    |
| Classes, membership, invite codes                         | —                                                                          | class, membership, invite code                                                                                                                                                                                                       |
| Question bank, exams, rounds, attempts, grading, release  | — (`trellis-assessment` is an empty folder)                                | all of it                                                                                                                                                                                                                            |
| Exam from a link (C10)                                    | —                                                                          | round link code and on/off, a guest hand-in (name, optional email, guest id), a public read of one round by its code                                                                                                                 |
| Video lessons and assignments                             | the student video library (`/me/videos` in the contract)                   | video lesson, transcript fetch, assignment, progress                                                                                                                                                                                 |
| Review games from released exams (race record per paper)  | —                                                                          | released paper with keys, game run (score per round)                                                                                                                                                                                 |
| Notifications                                             | notification module (publish, list, read)                                  | chain event kinds and per-user recipients                                                                                                                                                                                            |
| Admin notice filters                                      | `audience`, `query` on the list                                            | status, severity, source module, publish date range                                                                                                                                                                                  |
| Admin notice write (create, edit, post, archive)          | `POST`, `PUT` with `If-Match`, `publish` with `Idempotency-Key`, `archive` | list `status`, `severity`, created-date range (status, level and date filter only the loaded page until then)                                                                                                                        |
| Admin user filters                                        | `status`, `type`, `q` on the list                                          | role, created and last sign-in date range                                                                                                                                                                                            |
| Messages (class threads, 1:1 threads, read marks, unread) | —                                                                          | conversation and message API: threads per class and per teacher-student pair, send, edit and recall within the window, per-person read mark and unread count, attachments, a `newMessage` notification kind with per-user recipients |
| Exam saved with no class                                  | —                                                                          | exam definition owned by the teacher (not by a class); save without a class                                                                                                                                                          |
| Assign an exam with the class preselected                 | —                                                                          | assign endpoint accepting a class; the `class` query is only a web convenience                                                                                                                                                       |
| Copy questions between exams (same bank)                  | —                                                                          | copy-questions command: add chosen question revisions to another exam (new revision) or a new exam, source untouched                                                                                                                 |
| Times in UTC, shown in local time (D6)                    | `TIMESTAMPTZ` columns                                                      | — (API sends and accepts UTC instants with an offset; no time zone column)                                                                                                                                                           |
| Assign = create and open; draft (D7)                      | —                                                                          | create round with `open` or `draft` state in one command                                                                                                                                                                             |
| Short invite codes (D8)                                   | —                                                                          | code generator, unique index, case- and dash-insensitive lookup                                                                                                                                                                      |
| Courses                                                   | course, lesson, publishing                                                 | not used by the web after D1                                                                                                                                                                                                         |
| Review cards and schedule (word and sentence cards)       | practice answers and streak (TL-160)                                       | cards, review log, daily limits, 04:00 study day, sentence card settings, topics, guide-seen mark                                                                                                                                    |
| Sentence exercises (TL-215)                               | `video-practice/answers`                                                   | `outcome`, `selfRating`, `context` on each attempt                                                                                                                                                                                   |
| "Ôn bài": own question sets (C9.5)                        | —                                                                          | private set (title, subject, text) and practice run (score, outcomes, idempotent id); no points, never in a gradebook                                                                                                                |
| Teacher home and student home                             | —                                                                          | composed reads over classes, rounds, video lessons, results                                                                                                                                                                          |
| Caption sources (admin)                                   | —                                                                          | order, on/off, daily caps, encrypted provider keys, usage per account, history (TL-207 plan)                                                                                                                                         |
| Teacher activity log `/studio/activity`                   | admin audit explorer only (TL-130)                                         | a teacher's own activity read                                                                                                                                                                                                        |
