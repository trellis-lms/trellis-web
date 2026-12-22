# TL-215 — [Plan] Personalized video learning: SRS, exercise framework and sentence review

Jira: [TL-215](https://tama-nguyen.atlassian.net/browse/TL-215), child of TL-9. Status: To Do, no sprint (plan only; owner, 2026-12-21).
Repository: the mock UI is committed on `feat/TL-215-personalized-video`; no backend work yet.

| Document                                               | Purpose / status                                                                                                                                                                                                                               | Affected areas                                                                                                                  | Commits                                  |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| [personalized-video-srs.md](personalized-video-srs.md) | Requirements narrowed by the owner, 2026-12-21 (D5 no level/suggestions; D7 learner only, no teacher features): requirements (FR-PV-*), mastery rule, sentence cards, pronunciation and translation (D8–D10), phases V1–V3 and P, mock UI list | web `entities/learning/videoStudy`, `entities/learning/review`, learner video and review pages; backend video practice (TL-160) | mock UI: `8bd79e0`, `91499ef`, `62c3a70` |

Related: [TL-205](../TL-205/README.md) shadowing plan (its voice parts are superseded by D1–D2 here), TL-185, TL-160. Teacher-side video work stays in TL-206 and TL-197.

## Mock UI (2026-12-21, on `feat/TL-215-personalized-video`)

Built on the preview store with sample data; no backend work.

| Part                                                             | Where                                                                                      |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Exercises, mastery, practising weak sentences (V1, V3)           | `entities/learning/videoPractice`, `learner/practice/exercises`, `learner/video/practice`  |
| Sentence cards, their decks, filter, card page and settings (V2) | `entities/learning/review`, `learner/review`                                               |
| Readings on captions, exercises and cards (P)                    | `entities/learning/videoStudy/videoStudy.pronunciation*`, `learner/practice/pronunciation` |

Review plays a sentence from its own moment of the video (captions off, `homeRange` in `useYouTubePlayer`); the browser's voice reads it only when the player is blocked or the transcript is a translation. The session route carries the player's security headers, so links to it load a new document (`useSessionLink`).
