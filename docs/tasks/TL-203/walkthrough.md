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
