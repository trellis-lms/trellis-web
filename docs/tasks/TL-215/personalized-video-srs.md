# Personalized video learning: requirements (SRS) and plan

Status: narrowed by the owner on 2026-12-21. The mock work of §11 is built (`8bd79e0`, `91499ef`,
`62c3a70`); §2 describes the state before it. No backend work yet: the phases of §10 on the backend
follow the integration roadmap (TL-207, trellis-backend). Covers the learner's own study of a video; teacher lessons and assignments are not
part of it (D7).

## 1. Purpose and scope

Make a learner's own video practice personal with plain, rule-based means: one way to practise
every mode, one record of each attempt, and the sentences the learner missed coming back as review
cards at the right time.

**In scope**

- One exercise framework for the self-study modes, with one result record per attempt.
- Per-sentence mastery from the learner's own attempts (simple counting rules, §8).
- Missed and saved sentences as spaced-repetition cards, on the same FSRS scheduler as words (P7 of
  TL-203).
- Pronunciation shown on transcript lines and cards: pinyin, zhuyin, IPA (D8).
- Line translation: the browser's translator first, Gemini on the server where it is missing (D9).

**Out of scope**

- Anything for the teacher: assigned video lessons, assign steps, class figures, re-assigning
  sentences (D7). Those stay with their own tickets (TL-206, TL-197).
- Pronunciation scoring and any upload or storage of a learner's voice (D1–D2).
- Sentence difficulty, a level estimate, placement checks, "vừa sức" selection, adaptive supports
  and video suggestions (D5): they need careful work in trellis-ai and come back as their own ticket.
- An AI tutor, chat, or machine-learned models.

## 2. What exists today (2026-12-21)

| Area                                                        | State                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Self-study video (`/video`, `entities/learning/videoStudy`) | Paste a link; transcript; loop a line, A–B loop, speed 0.5–1.25, hide or blur subtitles, bilingual lines; shadowing with self-rating hard/ok/good; dictation (token accuracy); cloze (up to 3 blanks); notes; saved sentences and words; in-browser speech recognition; browser translation. Answers go to `POST /api/video-practice/answers` (`FILL_BLANK`, `DICTATION`, `SHADOWING`). Each mode is its own panel with its own result shape. |
| Review (`entities/learning/review`)                         | FSRS-6 word cards (`ts-fsrs`), learning steps, daily limits, decks; calendar, forecast, word list. Words only.                                                                                                                                                                                                                                                                                                                                |
| Recordings                                                  | In memory for the visit only (`recordingCache`, TL-7); never uploaded.                                                                                                                                                                                                                                                                                                                                                                        |

Gaps this plan closes: each mode has its own result shape; nothing tracks which sentences a learner
has got; missed sentences never come back.

## 3. Owner decisions

| #   | Decision                                                                                                                                                                                                                                                                                               | Date       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| D1  | No pronunciation scoring: speech scoring is not accurate enough to judge a learner.                                                                                                                                                                                                                    | 2026-12-21 |
| D2  | A recording stays in the learner's browser only: never on the backend, R2 or any other store. Shadowing is self-rated.                                                                                                                                                                                 | 2026-12-21 |
| D4  | Plan now, implement later.                                                                                                                                                                                                                                                                             | 2026-12-21 |
| D5  | No level estimate, difficulty scoring or suggestions for now; only what web and backend can do with simple rules.                                                                                                                                                                                      | 2026-12-21 |
| D6  | Sentence cards: at most 5 new a day by default; automatic sentence cards on by default, and the learner can turn them off.                                                                                                                                                                             | 2026-12-21 |
| D7  | Personal learning only: no teacher features in this ticket.                                                                                                                                                                                                                                            | 2026-12-21 |
| D8  | Pronunciation (pinyin, zhuyin, English IPA) comes from open libraries in trellis-ai (`pypinyin`, CMUdict); no paid service.                                                                                                                                                                            | 2026-12-21 |
| D9  | Translation: the browser's built-in translator by default; where it is missing (iOS, Firefox, older Android) the server translates with Gemini Flash-Lite, once per transcript version and language, stored with the transcript. DeepL and Azure rejected on cost. Details in TL-205's shadowing plan. | 2026-12-21 |
| D10 | Question generation from a transcript (for teachers) waits until after go-live.                                                                                                                                                                                                                        | 2026-12-21 |

(D3, what a teacher sees of shadowing, belongs to TL-206 and is recorded there.)

## 4. Terms

| Term (vi)   | Meaning                                                                         |
| ----------- | ------------------------------------------------------------------------------- |
| Video       | A video the learner pasted, with its transcript.                                |
| Câu         | One transcript cue: text, start and end time, word timings when known.          |
| Bài luyện   | One practice item on one sentence in one mode (shadowing, nghe chép, điền từ…). |
| Lần luyện   | One attempt at a bài luyện, with its result.                                    |
| Mức nắm câu | The learner's mastery of one sentence: new, learning, known (§8).               |
| Thẻ câu     | A spaced-repetition card for a sentence (§7).                                   |

## 5. Exercise framework

### 5.1 Exercise kinds

One registry, `VIDEO_EXERCISE_KINDS`, lists every mode. Each kind declares:

| Field                 | Meaning                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `needs`               | What the device must offer: `listen`, `microphone` (recording kept in the browser), `keyboard`. A kind whose needs are missing is hidden with a reason. |
| `build(sentence)`     | Makes the item: blanks for cloze, the target for dictation. Pure and seeded, so a retry sees the same item.                                             |
| `grade(item, answer)` | `score` 0–100, or `null` for self-rated kinds. Pure.                                                                                                    |
| `outcome(result)`     | `missed`, `shaky` or `fine`: the one signal mastery and review use.                                                                                     |

Kinds at the start (thresholds are named constants, `EXERCISE_OUTCOME`):

| Kind (vi)        | Item                                                                                | `missed`             | `shaky`    | `fine`    |
| ---------------- | ----------------------------------------------------------------------------------- | -------------------- | ---------- | --------- |
| Nghe và nhắc lại | play, then auto-pause (sentence length × 1.2) for the learner to say it; self-rated | hard                 | ok         | good      |
| Shadowing        | listen, repeat, compare with own recording; self-rated                              | hard                 | ok         | good      |
| Nghe chép        | type the sentence                                                                   | < 60                 | 60–89      | ≥ 90      |
| Điền từ          | 1–3 blanks                                                                          | the only blank wrong | some wrong | all right |

Later kinds are one registry entry each, no page change: sắp xếp từ, chọn từ nghe được.

### 5.2 Attempt record

```text
ExerciseAttempt
  id            client id, so a retried request records once
  learnerId
  sentenceRef   { videoId, transcriptRevision, cueIndex, startMs, endMs }
  kind          VIDEO_EXERCISE_KINDS value
  context       selfStudy | review
  score         0–100 or null
  selfRating    hard | ok | good | null
  answer        typed text for dictation / cloze; null otherwise (never audio)
  outcome       missed | shaky | fine
  at            UTC instant
```

Append-only; mastery and sentence cards are computed from it. It extends the backend's
`video-practice/answers` (TL-160) with `outcome`, `selfRating` and `context`.

### 5.3 One way to show a mode

Every mode is one component with the same props (`item`, `sentence`, `onResult`), loaded lazily
from the registry. The self-study page and the review session both render modes from it. The
1,000-line `VideoStudyPage` is split along this seam.

## 6. Functional requirements

### A. Framework

- **FR-PV-A1** Every practice mode is a registry kind; adding a kind changes no page.
- **FR-PV-A2** Every answered item writes one `ExerciseAttempt`; a skipped or only-revealed item
  writes nothing.
- **FR-PV-A3** The video page and the review session render modes from the registry with the same
  grading.
- **FR-PV-A4** Recordings never leave the browser (D2); leaving the video clears them.

### B. Mastery

- **FR-PV-B1** Each sentence the learner practised has a mastery: new, learning or known (§8).
- **FR-PV-B2** The video page shows mastery on each sentence row as a badge (never a coloured
  stripe) and a summary ("12 câu đã nắm · 5 câu đang luyện").
- **FR-PV-B3** "Luyện câu chưa nắm" builds a set of up to 10 sentences: due sentence cards of this
  video, then `learning` sentences, then the rest in order. Each shows why it is there ("bạn sai câu
  này hôm qua", "đến hạn ôn").
- **FR-PV-B4** Cloze grows with mastery of the sentence: 1 blank → 2 → 3 → dictation.

### C. Sentence cards

- **FR-PV-C1** A sentence becomes a card when an attempt is `missed`, when two attempts in a row are
  `shaky`, or when the learner saves it. One card per learner per sentence (§7).
- **FR-PV-C2** Sentence cards use the same FSRS scheduler, daily limits and study day as word cards,
  sit in the video's deck and appear in the same review session; at most 5 new a day by default (D6).
- **FR-PV-C3** A sentence card is answered as a registry kind picked by its state: new → listen and
  self-rate against the shown text, learning → cloze, review → dictation or "nghe và nhắc lại".
  Outcome maps to rating: missed → Lại, shaky → Khó, fine → Được; Dễ only when pressed.
- **FR-PV-C4** "Xem trong video" opens the video at the sentence (`?t=`).
- **FR-PV-C5** The learner can suspend a sentence card and turn automatic sentence cards off (D6);
  saved sentences are always cards.

### D. Pronunciation and translation

- **FR-PV-D1** For zh, every transcript line carries pinyin (zh-CN) or zhuyin (zh-TW), chosen by
  the lesson's pronunciation standard; for en, IPA per word. Computed once per transcript version
  in trellis-ai (D8) and stored with it; polyphonic characters by context, as TL-205 §7.
- **FR-PV-D2** A "Phiên âm" toggle shows it above the words in the current caption, the transcript
  list and the back of word and sentence cards; the choice is remembered per language.
- **FR-PV-D3** A language with no pronunciation data hides the toggle; nothing is guessed in the
  browser.
- **FR-PV-D4** Translation keeps today's UI (`machineTranslationOptions`, `ServerTranslationStatus`):
  on-device when the browser can, the server otherwise (D9). The back of a sentence card shows the
  stored translation when there is one, else translates on the device, else shows none.

## 7. Sentence card model

```text
ReviewCard (existing) gains
  cardKind      word | sentence
  sentenceRef   { videoId, transcriptRevision, cueIndex, startMs, endMs }   for sentence cards
  text          the sentence; translation when known
```

- Identity: one card per learner and `(videoId, normalized text)`, so the same line in a new
  transcript revision keeps its schedule; a text change starts a new card.
- Deck: one per video, grouped under "Video của tôi".
- The word list (`/learn/review/words`) gets a "Câu" filter; the card page shows the video link and
  the attempts on that sentence.

## 8. Mastery rule

- **known**: two `fine` attempts on different days with no `missed` since. Self-rated kinds alone
  need `good` on two different days.
- **learning**: any other practised sentence; a `missed` moves known back to learning.
- **new**: never practised.

All thresholds are named constants; the same attempts always give the same mastery.

## 9. Non-functional requirements

- **Privacy:** audio never leaves the device. Attempts are the learner's own data: kept while the
  account exists, exported and deleted with it.
- **Performance:** mastery and sets come from the learner's attempts on one video; mode components
  load lazily, so the video page keeps its bundle budget.
- **UI:** five screen states, 375 px first, vi/en/zh, keyboard and screen-reader access, no raw ids,
  no coloured side stripes, Astryx first, tokens only.

## 10. Phases

| Phase                          | Work                                                                                                               | Done when                                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| V1 Framework                   | Registry, attempt record, mode component contract; the video page moved onto it; "Nghe và nhắc lại" added.         | Every mode works from the registry and writes one attempt.                                                     |
| V2 Sentence cards              | `cardKind: sentence`, creation rules, decks, review session renders registry kinds, "Câu" filter, settings toggle. | A missed dictation line comes back as a card on the right day and "Xem trong video" seeks to it.               |
| V3 Mastery                     | Mastery badges and summary, "Luyện câu chưa nắm", cloze ladder.                                                    | Attempts move mastery as §8; the set follows FR-PV-B3 with reasons.                                            |
| P Pronunciation (any time)     | Pronunciation fields on transcript lines and cards, the toggle, fixtures for zh-CN, zh-TW and en.                  | The toggle shows pinyin / zhuyin / IPA in all three places at 375 px; a language without data shows no toggle. |
| Later (own ticket, trellis-ai) | Difficulty, level estimate, right-level selection, suggestions.                                                    | –                                                                                                              |

Translation needs no phase here: the web UI exists; Gemini is backend and trellis-ai work (TL-208).

Each phase is mock first (web), then backend. V2 and V3 can run in parallel after V1. V2 feeds the
mistakes notebook of TL-185; the attempt record extends TL-160.

## 11. Mock UI work (web, before any backend)

Mock data on the preview store; bump its VERSION when the model changes. Five screen states, 375 px
first, vi/en/zh, Astryx first, no raw ids, no coloured side stripes, no bundle budget raised.

| Phase | Screen                                | Mock change                                                                                                                                                      |
| ----- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V1    | Video page (`/video`)                 | Modes rendered from the registry; split `VideoStudyPage` along it; new "Nghe và nhắc lại" mode (auto-pause, self-rating); attempts written to the preview store. |
| V2    | Review session                        | Sentence card faces per FR-PV-C3, "Xem trong video".                                                                                                             |
| V2    | Word list → "Từ và câu"               | "Câu" filter; sentence card page with its attempts.                                                                                                              |
| V2    | Review settings                       | "Tự tạo thẻ câu" toggle, new sentence cards per day (default 5).                                                                                                 |
| V3    | Video page                            | Mastery badge per line, summary line, "Luyện câu chưa nắm" with reasons, cloze ladder.                                                                           |
| P     | Video page, review session, card page | "Phiên âm" toggle; pronunciation above the words; fixtures with pinyin, zhuyin and IPA.                                                                          |

Order: V1 → V2 and V3 (in parallel) ; P any time.

## 12. Acceptance scenarios (fixture: Minh Anh studying her own video)

1. Every mode on the video page comes from the registry and each answer writes one attempt. (A1–A3)
2. Minh Anh records shadowing; leaving the video leaves no recording anywhere. (A4, D2)
3. She fails a dictation line (45 %); it comes back as a sentence card answered as cloze;
   "Xem trong video" opens the line. (C1–C4)
4. With automatic sentence cards off, a missed line makes no card; a saved line still does. (C5)
5. After two good days on a line, it shows "đã nắm"; one miss puts it back to "đang luyện". (B1, B2)
6. On a Chinese video, "Phiên âm" shows pinyin over the current line, the transcript and the card;
   an English video shows IPA; a Spanish video has no toggle. (D1–D3)
7. On an iPhone, translation comes from the server and is reused on the next visit; on Chrome desktop
   it is translated on the device. (D4)
8. Every new screen: five states, 375 px with no horizontal scroll, vi/en/zh, no raw ids.
