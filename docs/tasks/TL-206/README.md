# TL-206 — [Web mock] Shadowing video lessons: paste a link, assign, shadow line by line, missed lines in review

Jira: [TL-206](https://tama-nguyen.atlassian.net/browse/TL-206). Status: To Do, observed 2026-12-21.

| Document                             | Purpose / status                                                                                                                                                                                                    | Affected areas                                                                                                                          | Commits          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| [ui-definition.md](ui-definition.md) | Approved 2026-12-21 (Vietnamese, because the owner approves from it). UX, screens, figures, states, sample data and checks. Steps 1 and 2 of §8 and the lesson list (§4.1) are built; §4.7 and the full walk remain | `features/learning/studio/videoLessons`, `learner/assignments/videoLesson`, `entities/instructor/videoLessons`, `videoLessons` messages | e7ad0be, 5f54fdd |
| [word-topics.md](word-topics.md)     | Saved words grouped by topic: rules and the comparison of three free models (Vietnamese). Approved; mock built; no backend yet                                                                                      | `entities/learning/review`, `learner/review/words`, `learner/review/session`, `learnerReview` messages                                  | 99262f7          |

Related: [TL-205](../TL-205/shadowing-plan.md) (product decisions), [TL-215](../TL-215/personalized-video-srs.md)
(exercises and sentence cards, reused here), TL-207 (backend, starts after this mock is approved).

The Jira description still says the teacher listens to recordings. The owner replaced that on
2026-12-21: recordings stay in the student's browser.
