# TL-203 second walk, C1–C10 and the student's own areas (2026-12-22)

Mock dev server with the Studio, Learning and admin-preview flags, as Lan Chi and Minh Anh. "Blank"
is "Xem như tài khoản mới"; "sample" is "Đặt lại dữ liệu mẫu". Sample-pass rows marked "open" only
opened and read the page; the actions behind them were done in the blank pass.

| Step                                                                       | Chain   | Pass   | Width      | Result                          |
| -------------------------------------------------------------------------- | ------- | ------ | ---------- | ------------------------------- |
| Welcome and quick tour, teacher and student                                | P8      | blank  | 375        | ok                              |
| Create a class and an invite code; student joins; teacher bell once        | C1      | blank  | 375        | ok                              |
| Sample exam in the text editor, new question bank, save and assign         | C2      | blank  | 375        | ok after fixes                  |
| Video lesson from the library: edit, assign                                | C3, C4  | blank  | 375        | ok                              |
| Assign an exam to the class; student bell once per item                    | C4      | blank  | 375        | ok                              |
| Student takes the exam; shadowing, dictation, watch; lesson completed      | C5      | blank  | 375        | ok; video replaced by the voice |
| Release the auto-scored result; student bell once; result detail           | C6      | blank  | 375        | ok                              |
| Teacher home, class page, learners, learner detail, exam page, not found   | C7      | blank  | 375 + dark | ok after fixes                  |
| Notifications, teacher and student                                         | C8      | blank  | 375        | ok after fixes                  |
| Copy questions, assign as homework, class page                             | C9      | blank  | 375        | ok after fixes                  |
| Share link on; guest takes the exam; release; unknown code                 | C10     | blank  | 375        | ok after fixes                  |
| Review home, flashcard session, word list, card page, missing card         | own     | blank  | 375        | ok after fixes                  |
| "Ôn bài": own set, flashcards, games; replay of a released exam            | own     | blank  | 375        | ok after fixes                  |
| Self-study video page and study screen                                     | own     | blank  | 375        | ok after fixes                  |
| Retake: two attempts, the higher one counted and labelled                  | own     | blank  | 375        | ok after fixes                  |
| Home, classes, students, exams, rounds (open)                              | C1, C7  | sample | 375 + 1280 | ok after fixes                  |
| Round tabs: hand-ins, results, statistics, settings; question bank dialog  | C2, C4  | sample | 375 + dark | ok after fixes                  |
| Grade a written answer; change the score (a reason is asked)               | C6      | sample | 375        | ok                              |
| Video lessons: list, detail, new (open); student lessons with a final exam | C3, C5  | sample | 375 + dark | ok                              |
| Teacher inbox and admin notices (open)                                     | C8      | sample | 375 + dark | ok after fixes                  |
| Student home, assignments, results, result detail, review, practice        | own, C5 | sample | 375 + 1280 | ok                              |
| Self-study video study screen (open)                                       | own     | sample | 1280       | ok                              |

## Fixed during the walk

Paths are under `src/`; i18n means `i18n/messages/{vi,en,zh}` (some wording only in `vi`).

- Page title and phone breadcrumb were cut or wrapped out of the top bar; the inbox had no title: `features/shell/{AppTopBar.tsx,shell.constants.ts}`, i18n `shell`.
- "em", "Phiên…", "duyệt", "nhại", "transcript" and other stiff or wrong Vietnamese wording: i18n `teaching`, `videoLessons`, `instructor`, `videoStudy`, `videoPractice`, `learning`, `learnerReview`, `home`, `shell`, `examBuilder`, two reminder fixtures.
- Statistics note said the latest score counts; it is the highest: i18n `instructor`.
- Practice and homework modes promised answers at once; they appear on release: i18n `instructor`.
- Create-class, empty question bank, import and share-link copy: i18n `teaching`, `examBuilder`, `importFirst`, `instructor`.
- New round with no class now offers to create one: `features/learning/studio/sessions/NewSessionPage.tsx`.
- Exam mode radios squeezed on a phone: `studio/sessions/SessionSettingsForm.tsx`.
- Round page on a phone showed the side cards before the tab content; an internal revision number showed in a dialog: `studio/sessions/{hub/SessionRail,SessionCommandDialog}.tsx`.
- Hand-in cards cut names and said "not released / waiting" two or three times: `studio/sessions/hub/ResultsRoster.tsx`.
- Results rows of class members had no hand-in time: `studio/results/SessionResults.tsx`.
- Exam title repeated under an identical round name: learner assignment and result screens, `studio/assessments/catalog/RoundRow.tsx`, `studio/learners/InstructorLearnerDetail.tsx`, `studio/videoLessons/detail/AssignVideoDialog.tsx`, `features/examLink/pages/ExamLinkBody.tsx`.
- Averages noted unreleased papers when there was no average: `studio/groups/classes/{ClassCard,ClassDetailView}.tsx`.
- Class list counted a student once per class: `studio/groups/classes/ClassListView.tsx`.
- Student list showed an invented progress figure and an id inside the sample email: `studio/learners/InstructorLearnersPage.tsx`, `entities/instructor/learners/`.
- Stat tiles squeezed on a phone: `learner/results/ResultsPage.tsx`, `learner/assignments/AssignmentsBoard.tsx`.
- Back and cancel on a copied or revised exam went to the list, not the exam: `studio/assessments/examText/`.
- "Save your answers before leaving" shown when nothing was being answered: `shared/assessment/LearnerAssessmentRuntime.tsx`.
- Switching between attempts broke the back button: `learner/results/{ReleasedAttempts,ResultDetail}.tsx`.
- Two decks with the same title and no explanation in review; "quên 0 lần" not capitalised: i18n `learnerReview`.
- Language pickers cut to one word on a phone: `learner/video/study/StudyScreen.tsx`.
- Class names cut on the student home: `learner/home/StudentHome.tsx`.
- Bundle budget failed on the new-video-lesson route; the sample transcripts now load after the form: `studio/videoLessons/create/`, `entities/instructor/videoLessons/`.

## Needs owner

- A teacher signing in lands on `/learn` and sees the student welcome first. Suggest landing on `/studio/home`.
- A blank account must create a question bank before it can save its first exam. Suggest a default bank.
- Releasing results asks for a typed reason; D7 only asks one for changing a started round. Suggest optional.
- "Luyện tập" reads as instant answers, but the student waits for a release. Should auto-scored practice release itself? (The wording now says it waits.)
- "Ngân hàng câu hỏi" in the text editor offers a fixed sample set, not the teacher's own banks.
- The text editor has no essay type, so a blank account can only reach essay grading through a question bank or import.
- A fully auto-scored hand-in does not notify the teacher (the inbox lists only work waiting for grading). Intended?

## Not walked

- Messages: hidden behind a flag.
- Leave-page and full-screen counting while taking an exam; microphone recording; real YouTube playback (the player fails headless).
- File import, class archive, round cancel and archive, account settings: outside the chains or unchanged.
- Sample pass: the chains were not redone end to end; see the "open" rows.
- `en` and `zh` screens were not viewed; only key parity is checked.

## Follow-ups applied (2026-12-22)

- A teacher lands on the teacher home; the teaching area now asks for the teaching permission.
- A first question or exam creates the bank "Câu hỏi của tôi"; the editor's bank menu lists the
  teacher's own banks; the text format has an essay type.
- Releasing results asks no reason. A practice paper with no essay is released on hand-in.
- Answers save about 1 s after a change; an overdue open paper is handed in with what was saved.
- A paper regraded after release reads "Điểm đã đổi, chưa công bố lại"; the old result stays until
  released again.
- Deleting a review card keeps its answers. "Ôn bài" progress is kept by question id.
- "Tạm dừng quyền học" is removed; the activity log names the signed-in teacher.
- Registration is on in the mock. Sign-in and reachable public pages speak of classes, not courses.
  Unrouted course screens and admin pages keep their old wording.

## Gap walk (2026-12-22)

375 px, mock dev server. Covers the items under "Not walked" above.

- Leave and full-screen counting: ok; the third leave hands the paper in and the teacher sees it.
  The warning toast covered the timer and hand-in button (fixed).
- Import: `.txt` ok; question import refuses `.docx`, which is not supported yet. Raw row locations
  and stiff wording fixed.
- Class archive: ok. The confirm dialog did not say what would happen (fixed).
- Round cancel and archive: ok. A cancelled round showed students as absent, counted papers as
  waiting for release and still offered sharing and editing (fixed). The confirm dialogs now say
  what ends.
- Account: ok for teacher and student.
- `en` and `zh` on teacher home, exam page, round results, student home and review: text fits.
  "Session" and "learner" wording replaced, and the round tabs keep the chosen tab in view.
- Public pages showed blank bands in a full-page view: scroll reveals faded from nothing, so
  content not yet scrolled to was invisible. Reveals now move without fading. The closing band's
  dark-on-blue paragraph and button are fixed. Home, educators, pricing and resources checked at
  375 and 1280 px, light and dark.
- "Tạo từ ngân hàng câu hỏi" searches every bank, starting at the current one. A new exam is filed
  in the bank of its first question; a question from another bank is referenced, not copied.
- Removed the admin course and cohort screens and the sample figures on the educators page.

### Decided by the owner

- A class is not archived while it has an open or scheduled round, or a video lesson that is not past
  its due date and not finished by every student of the class. The dialog lists them with links. An
  archived class can be restored; revoked invite codes stay revoked.
- The Organizations screens are removed from the admin preview.
- The pricing and resources pages are removed, with the CATALOG release flag, until there is real
  content.

Checked at 375 px in `vi`: the refusal and its links, restore, archive again.

### Needs owner

- A video lesson has no "close" action: a teacher who wants to archive a class waits for the due date.
- An open round with no closing time has to be closed by hand before its class can be archived.

# TL-203 walk, C1–C8 (2026-12-20)

Walked on the mock dev server as Lan Chi (teacher) and Minh Anh (student), 1280 px, after "Reset
sample data". Steps follow §9 of [business-flows-plan.md](business-flows-plan.md).

| Step                                                          | Chain | Result                                                                        |
| ------------------------------------------------------------- | ----- | ----------------------------------------------------------------------------- |
| Create class "Tiếng Anh giao tiếp · thử"                      | C1    | ok: listed, 6 classes                                                         |
| Create invite code                                            | C1    | ok, see bugs 1–2                                                              |
| Minh Anh joins with the code                                  | C1    | ok: class in "My classes"; Lan Chi's roster and bell (4 → 5)                  |
| Assign "English writing · short task" to the class            | C4    | works, see bugs 3–5                                                           |
| Minh Anh sees it under To do, bell                            | C4    | ok after fix (bell 12 → 13)                                                   |
| Minh Anh answers and hands in                                 | C5    | ok, see bug 6                                                                 |
| Lan Chi sees the hand-in, bell (5 → 6), grades the essay 9/10 | C6    | ok, see bugs 7–8                                                              |
| Release the result                                            | C6    | ok, see bug 9                                                                 |
| Class page: average, hand-in rate                             | C7    | ok, see bugs 10–11                                                            |
| Minh Anh: result 29/30 with feedback, bell (13 → 14)          | C6    | ok                                                                            |
| Review                                                        | C5    | ok: the new exam is not a game yet, since its answers open only after closing |
| Messages, bell, admin notices                                 | C8    | walked earlier the same day                                                   |
| Video lesson assign                                           | C3–C4 | not walked again (walked at P3)                                               |

Fixed during the walk:

- An exam round with no opening time never reached the student's bell. It is now announced at the
  moment the teacher opened it (`publishedAt`).
- The instructor store, mounted before the session was known (a hot reload, a slow `me`), started
  from the seed and then saved the seed over the user's sample. It now mounts again once the user
  is known, so the saved sample is read instead of overwritten.
- "lần giao đề" → "đề đã giao", and "học viên" → "học sinh" in every Vietnamese string (glossary).

**2026-12-22:** this is the only recorded walk. P6.4 asks for a second one; the fixes from a later
pass over both flows are in `06672b0` but its steps were not recorded here. Messages are now hidden
behind a flag, so row C8 no longer covers them.

## Bugs left

Fixed after the walk (D6–D8, C9): 1 the long invite code, 3 "Giao đề cho lớp" without the class,
4 a reason asked when creating or opening a round, 5 assigning took two steps, 10 relative times
on the device clock, 11 the roster score under "Tỉ lệ nộp bài". 2 is fixed for the invite note and
the grading confirmation. Fixed in P6.1/P6.2 (2026-12-20): 3 raw ids (the hand-in receipt, the
results row, the import receipt and provenance no longer print internal ids) and 4 the grading
confirmation (a written answer is scored in place on the student's paper; only changing a score
asks for a reason).

Fixed in P6.4 (2026-12-20): 2 and 3 wording (no "mô phỏng"/"mock" in teacher or student copy;
lớp, giáo viên, đề thi, học sinh; "Đề thi mới"), 4 the "released" state (a badge with the release time
on the round's result rows and the student's paper), 5 answer choices (native radio/checkbox with a
label) and the score field label, and from the C10 test: the round's own teacher opening the link gets
a preview, and link guests show the email or the hand-in time.

Left on purpose: admin screens keep "duyệt" (content review queue) and the messaging/admin simulation
controls keep "mô phỏng".

## Later

Planned in detail as phase P6 of [business-flows-plan.md](business-flows-plan.md#7-phases)
(P6.1 attempt record for the teacher, first; P6.2 full-screen exam page; P6.3 local times; P6.4
these bugs and two from the C10 test).
