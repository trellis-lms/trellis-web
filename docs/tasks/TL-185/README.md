# TL-185 — [R1] Mistakes notebook across all contexts with retry and jump to the video segment

Jira: [TL-185](https://tama-nguyen.atlassian.net/browse/TL-185). Status: screens read the backend (`/api/me/mistakes`); not merged.

| Area    | Impact                                                                                                     |
| ------- | ---------------------------------------------------------------------------------------------------------- |
| Screens | `/learn/mistakes`, `/learn/mistakes/practice`, a note on the released result, sidebar entry                |
| Code    | `entities/learning/mistakes`, `features/learning/learner/mistakes`, `mistakes` messages                    |
| API     | Numbered server pages; exam retries are graded by the server; own-set and video retries use their own APIs |
| Player  | The practice page joins the route-scoped player headers in `next.config.ts`                                |
| Mocks   | `mocks/mistakes.handlers.ts`, a small fixed notebook                                                       |

Behaviour worth knowing:

- Exams whose answers are still closed are counted by exam, never by wrong question.
- A practice round reads ten at most; "continue" asks the most missed not yet asked.
- A video sentence given up on sends nothing and stays in the notebook.
- The backend's decisions are in its own `docs/tasks/TL-185`.
