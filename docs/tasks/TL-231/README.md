# TL-231 — Spanish, Italian, Portuguese and Russian: answer checking, fill-in blanks and letter keys

Jira: <https://tama-nguyen.atlassian.net/browse/TL-231>

Status (27 Dec 2026): answer checking, fill-in and letter keys merged (#64); the automatic-caption measurement
and the warning for tracks of unknown kind are on `fix/TL-231-caption-kind`, not merged.

| What                                | Purpose                                                                        | Affects                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| This file                           | Caption accuracy measurement and what teachers are told                        | `AutoCaptionsNotice`, study track labels, public video badges        |
| `trellis-backend`, same branch name | Stores and returns whether the kind is known                                   | transcript and public video API, `video_transcript.track_kind_known` |
| `trellis-ai`, same branch name      | Reads the kind of a Supadata track from line timing and reports when it cannot | video-transcript worker                                              |

## What teachers are told

- One notice for all four languages; no language gets a stronger warning or different dictation or fill-in
  treatment on this sample.
- es, it: close to the human track (lenient word error rate 0.5% / 1.0%; about 95% of sentences match).
- pt, ru: wider spread (5.4% / 6.5%; about 71-73% of sentences match). Each also has a video under 1%, and
  English is 4.1% / 78%: the video (fast, spontaneous talk; how edited the human track is) matters more
  than the language.
- The notice shows for automatic captions, and with its own wording when the kind is unknown. It is silent
  only for a track known to be uploaded.
- Learners are not told an unknown track was made by a person either: the study screen and the public list
  say the origin is unknown, and the public list's two caption filters leave such videos out.
- A track's kind from Supadata comes from timing, because the service does not say: in the sample below and
  an earlier Supadata run, 79-100% of lines in automatic tracks were still on screen when the next started,
  against 0-1% in uploaded ones. 70% or more is read as automatic, 5% or less as uploaded.

## Measurement: results (human track = reference)

| lang        | video       | min | ref words | WER % | WER lenient % | sentences exact % | sentences right, lenient % | left out: auto-only / human-only words | auto sentence marks /100 words |
| ----------- | ----------- | --- | --------- | ----- | ------------- | ----------------- | -------------------------- | -------------------------------------- | ------------------------------ |
| es          | ESwDIXXyh_Y | 14  | 1391      | 0.6   | 0.6           | 95.0              | 95.0 (120)                 | 0/0                                    | 6.6                            |
| es          | RKx7bljyuSw | 13  | 1630      | 0.5   | 0.3           | —                 | — (0)                      | 0/0                                    | 0.0                            |
| es          | g6zBmBUOMhY | 9   | 1326      | 1.2   | 0.6           | 89.2              | 94.6 (93)                  | 0/0                                    | 7.2                            |
| it          | BcewEhg40rs | 13  | 1609      | 1.9   | 1.3           | 79.5              | 85.9 (78)                  | 0/0                                    | 0.0                            |
| it          | MRVK3usRRyM | 13  | 1421      | 0.9   | 0.5           | 96.5              | 98.4 (318)                 | 0/0                                    | 23.7                           |
| it          | k_jlAx96ACs | 12  | 1071      | 1.6   | 1.4           | 88.5              | 89.7 (87)                  | 0/0                                    | 11.0                           |
| pt          | 2igfLjjBuZw | 15  | 2256      | 7.1   | 6.8           | 62.6              | 64.8 (179)                 | 0/0                                    | 7.3                            |
| pt          | HQqE3Qy9L4Y | 11  | 1430      | 9.2   | 8.5           | 55.7              | 59.1 (115)                 | 0/0                                    | 0.0                            |
| pt          | GkbJFO-zfyI | 16  | 1580      | 0.9   | 0.7           | 95.7              | 96.8 (93)                  | 0/0                                    | 5.8                            |
| ru          | GnHufRUiYdM | 5   | 644       | 4.2   | 4.0           | 75.4              | 77.2 (57)                  | 0/0                                    | 0.0                            |
| ru          | cP2o8AuhuAY | 15  | 1290      | 1.2   | 0.9           | 80.0              | 85.5 (55)                  | 0/0                                    | 12.5                           |
| ru          | iPCCcBAVpC8 | 18  | 2433      | 12.1  | 10.1          | 64.0              | 70.2 (342)                 | 28/25                                  | 0.0                            |
| en          | arj7oStGLkU | 14  | 2320      | 5.0   | 4.6           | 71.5              | 73.0 (137)                 | 0/15                                   | 0.0                            |
| en          | 8S0FDjFBj8o | 6   | 884       | 2.9   | 2.8           | 84.6              | 85.6 (104)                 | 0/0                                    | 13.1                           |
| it-excluded | J7xPhVLCRTA | 10  | 633       | 4.4   | 3.6           | 80.0              | 82.2 (90)                  | 207/0                                  | 18.2                           |
| it-excluded | w6QWyjpZOMM | 14  | 1752      | 23.5  | 22.9          | 60.6              | 61.4 (414)                 | 0/73                                   | 0.0                            |

### Pooled per language

| lang        | videos | words | WER % | WER lenient % | range of lenient WER | sentences exact % | sentences right, lenient % |
| ----------- | ------ | ----- | ----- | ------------- | -------------------- | ----------------- | -------------------------- |
| es          | 3      | 4347  | 0.8   | 0.5           | 0.3–0.6              | 92.5              | 94.8 (213)                 |
| it          | 3      | 4101  | 1.5   | 1.0           | 0.5–1.4              | 92.3              | 94.8 (483)                 |
| pt          | 3      | 5266  | 5.8   | 5.4           | 0.7–8.5              | 68.5              | 70.8 (387)                 |
| ru          | 3      | 4367  | 7.7   | 6.5           | 0.9–10.1             | 67.4              | 72.9 (454)                 |
| en          | 2      | 3204  | 4.4   | 4.1           | 2.8–4.6              | 77.2              | 78.4 (241)                 |
| it-excluded | 2      | 2385  | 18.4  | 17.8          | 3.6–22.9             | 64.1              | 65.1 (504)                 |

### Error kinds (count per 100 reference words)

| kind               | es   | it   | pt   | ru   | en   |
| ------------------ | ---- | ---- | ---- | ---- | ---- |
| name/capitalised   | 0.02 | 0.02 | 0.19 | 0.41 | 0.28 |
| number             | 0.12 | 0.17 | 0.06 | 0.16 | 0.03 |
| function word      | 0.12 | 0.29 | 2.89 | 2.18 | 1.72 |
| word ending        | 0.09 | 0.20 | 0.13 | 0.73 | 0.25 |
| other wrong word   | 0.14 | 0.34 | 1.35 | 1.40 | 0.75 |
| word dropped/added | 0.14 | 0.20 | 0.87 | 1.74 | 1.12 |
| accent             | 0.09 | 0.07 | 0.11 | 0.00 | 0.00 |
| yo                 | 0.00 | 0.00 | 0.00 | 0.55 | 0.00 |
| filler             | 0.00 | 0.00 | 0.08 | 0.16 | 0.03 |
| repetition         | 0.00 | 0.00 | 0.04 | 0.02 | 0.03 |
| spacing/joining    | 0.05 | 0.17 | 0.11 | 0.37 | 0.19 |

## Method

- Lowercase, punctuation stripped, numbers as-is, apostrophes unified. Word-level edit distance; [sound] marks and "Name:" labels removed.
- "Lenient" ignores accents / ё, number words vs digits, fillers, repeats, joining (roughly what the answer checker forgives).
- Sentences are split on the human track's punctuation (none for RKx7bljyuSw). A sentence is right when nothing in it differs.
- Passages of 15+ words present on one side only are left out (column "left out").
- The scoring script and the downloaded tracks were throwaway files and are not kept in any repository.

## Sources

- Both tracks downloaded from YouTube on 25 Dec: ESwDIXXyh_Y RKx7bljyuSw 2igfLjjBuZw HQqE3Qy9L4Y GkbJFO-zfyI iPCCcBAVpC8 (and J7xPhVLCRTA w6QWyjpZOMM).
- Human via Supadata + auto via Apify (captionType=auto): g6zBmBUOMhY BcewEhg40rs MRVK3usRRyM k_jlAx96ACs GnHufRUiYdM cP2o8AuhuAY arj7oStGLkU 8S0FDjFBj8o.
- HQqE3Qy9L4Y is pt-PT, the other two pt videos pt-BR. GkbJFO-zfyI (16 min) and iPCCcBAVpC8 (18 min) exceed the 15 min limit.
- it-excluded: w6QWyjpZOMM mixes English and Italian (auto drops the English); J7xPhVLCRTA's human track omits 207 spoken words.

## Limits

- 2-3 videos per language: not enough to rank languages. Human tracks are not verbatim transcripts (some clean up speech, raising WER; very low WER suggests a track corrected from the automatic one, lowering it).
- Punctuation restore (PR 26) was not run: needs onnxruntime and a model download (no AI key). It would trigger (more than 40 words per sentence mark) on 6 of the 14 scored auto tracks: es 1, it 1, pt 1, ru 2, en 1. It changes sentence splitting, not WER.

## Error notes

- Numbers: the differences inspected were formatting (diez/10, sette/7, два/2), not mishearing.
- Names: rare per word but wrong when they occur (Homo habilis, Kerrigan, Russian first names).
- pt: many are pra/para, tá/está style and small words the human editor changed. ru: dropped small words and word endings (фруктозу/фруктозы). ё differences are forgiven by the app (rules.latin.ts).
