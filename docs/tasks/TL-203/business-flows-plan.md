# Business flows for the personal teacher: plan

Status: approved by the owner 2026-12-19 (D1–D5 below). P0 to P3 are committed. P4 is done: the teacher's student page, the review page with games from released exams (question picker, full screen), the end-of-lesson quiz, back buttons that return to the opening page, paged learner and admin lists, admin list filters, and a richer teacher and admin seed. P5 messages are done (conversations on the same store, teacher and student views, unread in the sidebar and the bell); the rest of P5 and the full walk remain.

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
| Courses are retired. That covers course pages, course editing, publishing and versions, course assignments, course admission requests, and course exams. The backend course module stays untouched; the web stops using it. |
| D2                                                                                                                                                                                                                          | Student video self-study (paste your own link) stays as a secondary entry under "Self-study"; teacher video lessons are the main path.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| D3                                                                                                                                                                                                                          | Student extras are removed from the sidebar and deleted in P2. They are the AI tutor, pronunciation, study plan, notes, bookmarks, achievements, practice modes, library, workbooks, revisions, study packs and catalog. None is a chain step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| D4                                                                                                                                                                                                                          | Averages across papers of different totals use the 10-point scale (`GRADE_SCALE`); a single paper shows its own total (73/100).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| D5                                                                                                                                                                                                                          | Notifications have no sidebar entry: a bell in the shared header opens a popover, and "See all" opens the restyled page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| D6                                                                                                                                                                                                                          | Times (owner, 2026-12-20): every stored time is a UTC instant (ISO 8601 with `Z`; `TIMESTAMPTZ` in the database). No time zone is stored with it. Screens show every time in the viewer's own local time zone (the browser's), and a time the user types is read in that zone and saved as UTC. Relative labels ("2 hours ago") count from the class clock in the mock and from server time in production.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| D7                                                                                                                                                                                                                          | Assigning (2026-12-20): "Giao đề" creates and opens the round in one step (scheduled when its opening time is in the future); "Lưu nháp" keeps it as a draft. Creating or opening a round asks for no reason; a reason is asked only when changing a round students may already have started.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| D8                                                                                                                                                                                                                          | Invite codes (2026-12-20): 6 characters from an alphabet without look-alikes (no 0/O/1/I/L), shown as `K7Q-4MP`; joining accepts any case, with or without the dash. Codes are unique, single-use and expire after 7 days.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| D9                                                                                                                                                                                                                          | Taking an exam (owner, 2026-12-20): answering happens on its own full-screen page, outside the app shell (no sidebar or top bar; only the exam title, timer, progress and "Nộp bài"). "Bắt đầu làm bài" opens it and asks the browser for full screen. Until hand-in the page records every time the taker leaves and comes back (tab or window hidden, focus lost, full screen left), with UTC times and time away. The taker sees a warning and the count ("Bạn đã rời bài 2 lần"); the teacher sees the count and the timeline on the hand-in and in grading. The same page serves class rounds and link takers (C10). The round's "Bảo mật" settings say whether full screen is required. Phones that cannot go full screen (iPhone Safari) still get the leave/return record. By default leaves are only recorded and the taker is warned; the teacher may turn on "hand in automatically after N leaves" in the round's "Bảo mật" settings (owner, 2026-12-20). |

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
| `notifications`                                                                                                                                 | **new (P5)**     | mock inbox of chain events `{id, recipientId, kind, refId, at, readAt}`; real mode uses the REST notification domain                                                                                     |
| `messaging`                                                                                                                                     | **new (P5)**     | `{conversations, messages, sequence}`: one class thread per class (members from the roster) plus 1:1 threads; read mark per person; messages keep an author id, hide, save and reaction lists per person |
| `courses`, `courseAssignments`, `studyPacks`, `workbooks`, `learningDocuments`, `withdrawals`, `toolLinks`, admission rows of `managedLearners` | **removed (P2)** | not chain steps (D1, D3)                                                                                                                                                                                 |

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
5. Open: whether a student (with no teacher) may write exams for self-study, and copying between different
   banks.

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

| Group      | Entries                                              |
| ---------- | ---------------------------------------------------- |
| —          | Home · My classes · Assignments · Results · Messages |
| Self-study | Review · Video self-study `/video`                   |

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

### P2 Sidebars and removal (D1, D3): Done (uncommitted)

| Task                                                                                                                    | Files                                                          |
| ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| New sidebars; no LIVE/FIXTURE split in mock mode                                                                        | `appAreas.ts`, `useNavContext.ts`, `shell/landing.ts`          |
| Secondary groups ("Self-study") are `foldable`: folded unless the current page is inside (owner, 2026-12-19)            | `appAreas.types.ts`, `shell/NavGroups.tsx` (done before P2)    |
| Delete course, study pack, workbook and student-extra routes, features, entities, fixtures and messages; budget entries | the lists in §6                                                |
| Store: drop the retired keys; build the Students page from members; bump `VERSION`                                      | `instructor.types.ts`, fixtures, `instructorPreviewStorage.ts` |

Done when:

- every sidebar entry in both areas opens a chain screen (no 404s, no inert rows);
- a grep finds no imports of the removed modules.

### P3 Video lessons (C3, C4.2, C5.2): Done (uncommitted)

Note: the end-of-lesson quiz (an attached exam) moved to P4; P3 ships the `watch`, `shadow` and `dictation` steps only.

| Task                                                                                                               | Files                      |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| Entity `entities/instructor/videoLessons/`: types, constants, fixtures, preview commands                           | new                        |
| Teacher list; create (paste link → transcript → key sentences and words → optional quiz); detail with assignments  | new `studio/videoLessons/` |
| Assign dialog; student view reusing the `VideoStudyPage` parts with a lesson source next to the pasted-link source | `learner/video/*`          |
| `videoProgress` writes; completion shown on the lesson and class pages                                             | as above                   |

Done when one walk takes a lesson from link → assignment → student completion → teacher figures.

### P4 Results and review (C5.3, C6.4, C7)

| Task                                                                                                                | Files                                         |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Student results list and detail with feedback, per release rules                                                    | `learner/results/`                            |
| Review: due flashcards, words saved from video lessons, released papers to reread, games from released exams (done) | `learner/review/`                             |
| Teacher student page: rounds and lessons across classes (done)                                                      | `studio/learners/InstructorLearnerDetail.tsx` |

### P5 Messages and notifications (C8), then the full walk

| Task                                                                                                                                                                                                                                                                             | Files                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `conversations` in the store; teacher and student message pages over it (done: class thread per class with members from the roster, 1:1 threads teacher to student, read marks per person, `newMessage` bell items and the sidebar dot from unread, thread deep link `?thread=`) | `features/messaging`, store               |
| Bell and popover in `AppTopBar`; restyled `/notifications`; chain events write `notifications`                                                                                                                                                                                   | `features/shell`, `features/notification` |
| `/admin/notifications` as notice management: filters, paging, compose, publish, archive (done: `AdminNoticesPage`; Edit on draft and posted, Post on draft and archived, Archive on posted, as the backend allows; compose offers Info and Warning only)                         | `features/admin`, `features/notification` |
| Admin users: filters for role and created / last sign-in date range (needs the backend params below)                                                                                                                                                                             | `features/admin/users`                    |
| Full walk of C1–C8 as both roles, recorded in `walkthrough.md` here (steps, outcome, screenshots named)                                                                                                                                                                          | this folder                               |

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
