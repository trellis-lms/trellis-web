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

## Bugs left

Fixed after the walk (D6–D8, C9): 1 the long invite code, 3 "Giao đề cho lớp" without the class,
4 a reason asked when creating or opening a round, 5 assigning took two steps, 10 relative times
on the device clock, 11 the roster score under "Tỉ lệ nộp bài". 2 is fixed for the invite note and
the grading confirmation.

Still open:

2. Other teacher-facing strings still say "mô phỏng".
3. The hand-in receipt prints raw ids (`session-20:personal-class-1:1002:attempt-1:receipt`); so
   does the teacher's results row.
4. The grading confirmation needs a tick box and a reason on top of the review step.
5. Glossary still broken in some screens: "Nhóm học", "Bài kiểm tra đã xuất bản", "Lớp cá nhân",
   "giảng viên", "kỳ thi", "duyệt", "người tham gia", "Bài kiểm tra mới".
6. After release the teacher's row shows no "released" state.
7. Answer checkboxes and score fields are missing from the accessibility tree's interactive list.

## Later (owner, 2026-12-20: noted, not started)

Run one after another, after C10, since all three touch the exam page and the results page:

1. D9: the full-screen exam page, outside the app shell, with the leave/return record and the
   "hand in automatically after N leaves" setting.
2. D6: show times in the viewer's local zone. `format.ts` and the wall-clock helpers read the
   browser's zone, with `APP_TIME_ZONE` only for the server render, and the round
   `settings.timezone` and video assignment `timeZone` fields added on 2026-12-20 come out.
3. The open bugs above, plus two from the C10 test: a teacher opening the link to their own round
   should get a preview, not a real hand-in; and guests with the same name need their email or
   hand-in time shown.
