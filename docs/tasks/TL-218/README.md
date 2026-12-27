# TL-218 — [BE] Review games from a student's released exam papers

Jira: [TL-218](https://tama-nguyen.atlassian.net/browse/TL-218). Status: screens read the backend (`/api/me/review-games`); not merged.

| Area    | Impact                                                                                     |
| ------- | ------------------------------------------------------------------------------------------ |
| Screens | "Replay your exams" on the practice page: search, numbered pages, picker, race, flip cards |
| Code    | `entities/learning/reviewGames`, `features/learning/learner/review`, `TimeAttackGame`      |
| API     | List, deck per round, best race score; contracts pinned to the backend branch commit       |
| Mocks   | `mocks/reviewGames.handlers.ts`, one sample paper; the old in-browser preview is removed   |

Behaviour worth knowing:

- A deck is read again each time a paper is opened, so what a teacher takes back applies at once; a changed release rule applies when the paper is released again.
- The score is sent once when a race ends; a failed save offers a retry and is not shown in the list.
- The backend's decisions are in its own `docs/tasks/TL-218`.
