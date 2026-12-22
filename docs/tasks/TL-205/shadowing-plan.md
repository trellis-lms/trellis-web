# Shadowing lessons from videos: plan

Owner decisions of 2026-12-20, from the TL-205 comments, plus what was worth taking from competing
tools. Rejected ideas are not listed.

## 1. Product

- **Free in all 11 product languages.** Competing tools give about five free uses; Trellis is free
  and adds the teacher↔student chain.
- **Non-technical teachers and students: paste a link or drop a file, and it works.** No source to
  choose, no required text to paste. The teacher sees one message: "Transcript ready · N lines worth
  checking"; fixing a line is optional.
- **The chain:** the teacher turns a video into a shadowing video lesson and assigns it to a class;
  the student repeats line by line and rates each line themself; the recordings stay in the
  student's browser and are never uploaded, and the teacher sees only which lines were shadowed and
  the student's own rating (owner, 2026-12-21; TL-215 §3); lines the student missed become cards in the review games (P4
  of TL-203), next to exam questions.
- **Learning from films:** official clips, trailers and scenes from studio and platform channels on
  YouTube or Bilibili, through the pasted-link path. The teacher picks a 2–3 minute scene, labelled
  "Film scene". Openly licensed films (Blender open movies, Creative Commons channels) work too.

## 2. Two ways in, one transcript model

1. **Teacher upload** (drag and drop, or from a phone). Trellis stores the file; a trellis-ai worker
   extracts the audio, runs ASR in the class language (Whisper large-v3 turbo; SenseVoice / FunASR for
   Chinese), splits sentences on punctuation and pauses, adds script and pronunciation, and marks
   low-confidence lines. Played in Trellis' own player. If the teacher has an SRT or VTT file, it is
   used instead of ASR.
2. **Pasted link** (any platform). The video plays in the platform's official embedded player.
   Captions come from the first source that answers, cheapest first:
   1. the shared library (below);
   2. `youtube-transcript-api`;
   3. Apify Dami Studio (lowest cost, no charge for videos without captions);
   4. Apify Streamers YouTube Scraper (steadiest, ten times the price, so last);
   5. **no captions at all:** Apify deAPI transcribes the video with AI, sentence times by default
      (word times later, for word highlighting or scoring).

   Supreme Coder, Supadata and TranscriptAPI are not used: each costs more than Dami and adds nothing
   Streamers does not already give as a fallback.

   Only when every source fails is the teacher offered path 1 ("upload this video").

Apify prices checked on 2026-12-20 (public store data, pay per event, Apify free tier):

| Actor                                                   | Per video                                                                                                             | Run start | 30-day runs (failed + timed out) | Users   | Use                                                                       |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------- | ------- | ------------------------------------------------------------------------- |
| Dami Studio YouTube Transcripts Extractor               | $0.0004 transcript; no charge for videos without captions                                                             | $0.0005   | 19,698 (0.0%; 0.6% aborted)      | 750     | First caption source                                                      |
| Supreme Coder Youtube Transcript Scraper                | $0.001 (free tier), $0.0007 on paid plans                                                                             | $0.00005  | 124,147 (4.3%)                   | 7,485   | Not used                                                                  |
| deAPI YouTube Transcript AI                             | $0.0075 + $0.00106 per minute (sentence times); $0.01063 + $0.00154 per minute (word times, speakers)                 | $0.00005  | 166 (0%)                         | 15      | Only for videos without captions, sentence times by default               |
| Streamers YouTube Scraper (`streamers/youtube-scraper`) | $0.004 per video (free tier; $0.0024–0.003 on paid plans), subtitles as an option; AI transcription $0.048 per minute | —         | 2,641,674 (1.1%)                 | 229,382 | Last caption fallback; not for transcription (about 45× deAPI per minute) |

The owner accepts a small, steady cost for stability (2026-12-20), and the terms risk of these
providers, including the AI actor that works from the platform's audio on its side. Trellis itself
still fetches no audio or video from a platform and runs no proxies. A daily spend cap per source
stops paid calls when reached; the library and the free sources keep working.

**Start on Apify's free plan** ($5 of usage a month, owner 2026-12-20): about 5,500 Dami transcripts,
or about 270 ten-minute videos through deAPI. The daily cap starts at a thirtieth of that ($0.16);
move to Starter (about $17–19 a month, paid as usage credit, per third-party trackers) when the
metrics show the free credit runs out. The Apify token is a trellis-ai secret
(`TRELLIS_APIFY_TOKEN`, `SecretStr`), never in the web or the backend.

**These actors cover YouTube only.** Other platforms (Bilibili, TikTok, …) have no caption source yet:
until research finds one, their links still embed, and the teacher is offered the upload path.

Both paths end in one backend transcript: lines with times, original script, pronunciation standard,
the teacher's edits, and a version. The student side and the review set never know the source.

**Translation and pronunciation (owner, 2026-12-21).**

- The browser's built-in translator stays the default. It runs on the device for free, on Chrome
  desktop 138+ and Chrome Android 161+ on supported devices; there is none on iOS or Firefox.
- Where it is missing, the server translates with Gemini Flash-Lite in trellis-ai, the
  existing server fallback of `machineTranslationOptions`. It runs once per transcript version and
  target language, and the result is stored with the transcript.
  - Input: numbered lines; output: JSON with one translation per line. A count mismatch is retried.
  - Paid tier only, thinking off, a daily spend cap.
  - Estimate: about $25–75 a month for 100 learners × 3 ten-minute videos a day, every line
    translated (2026-12-21 prices).
  - DeepL (~$2,000) and Azure (~$800) for the same load were rejected on cost.
- Pinyin, zhuyin and English IPA come from open libraries in trellis-ai (`pypinyin`, CMUdict), with
  no paid service.
- Question generation from a transcript, for teachers, waits until after go-live.

## 3. Shared video library

- Key: platform + video id + language. The first teacher's paste fetches; every later paste of the
  same video returns the existing lesson at once, including lines an earlier teacher fixed.
- Before anything is fetched, the library is checked; most pastes should never reach a paid call.
- **To decide in TL-205:** how long the platform's own captions are kept, and whether a teacher-edited
  transcript counts as lesson content kept with the lesson.

## 4. Errors: detailed codes inside, a few messages outside

Backend `ErrorCode`s, logged and counted per source; the teacher sees one of four messages, each with
its next step.

| Code                             | Handling                                           | Teacher sees                                                   |
| -------------------------------- | -------------------------------------------------- | -------------------------------------------------------------- |
| `TRANSCRIPT_SOURCE_BLOCKED`      | Skip that source for a cool-down, try the next one | nothing (next source answers)                                  |
| `TRANSCRIPT_SOURCE_RATE_LIMITED` | Bounded retry with backoff, then the next source   | nothing                                                        |
| `TRANSCRIPT_SOURCE_TIMEOUT`      | One retry, then the next source                    | nothing                                                        |
| `TRANSCRIPT_NO_CAPTIONS`         | Offer upload                                       | "This video has no subtitles yet. Upload it and we make them." |
| `TRANSCRIPT_LANGUAGE_NOT_FOUND`  | List the languages the video has                   | "Subtitles exist in: …. Pick one."                             |
| `VIDEO_UNAVAILABLE`              | Stop                                               | "This video is private or removed."                            |
| `VIDEO_EMBED_DISABLED`           | Stop before the lesson can be assigned             | "The owner does not allow this video on other sites."          |
| `TRANSCRIPT_INCOMPLETE`          | Reject; never import a partial transcript          | as no captions                                                 |

- **Embed check before assigning:** the lesson cannot be assigned while its video refuses embedding,
  so a student never opens a lesson that cannot play.
- **Never a silent partial transcript:** a source that returns fewer lines than its own track
  declares, or stops mid-video, counts as failed.

## 5. Measure

Per source: attempts, successes, each error code, time taken, and paid calls per day. This answers how
often the free path is blocked and what the paid fallback really costs, and drives the fair-use limit
per teacher (minutes of new processing per month, invisible for normal use).

## 6. Player

The player for uploaded videos takes its practice controls from
[martikyan/shadowplay](https://github.com/martikyan/shadowplay) (MIT, keep its copyright notice in any
ported file), rewritten to this repo's hooks, tokens and i18n:

- A/B repeat of the current line, with a pause before replay sized to the line's length;
- a "pass" mode that plays through without repeating;
- speed 0.5–1.5× without changing pitch, quick step back, keyboard shortcuts on desktop and large
  buttons on a phone;
- SRT → VTT parsing for uploaded subtitle files.

For embedded videos the same controls drive the platform's iframe player API.

## 7. Chinese script and pronunciation

- Keep the video's original script; the other script is a derived copy, converted by phrase with
  regional vocabulary (OpenCC s2twp / tw2sp profiles), marked as converted.
- Each lesson states its pronunciation standard (zh-TW or zh-CN: 垃圾, 和, 星期), used for display
  (no scoring: TL-215 §3).
- Polyphonic characters by context (g2pW, pypinyin), overridable by the teacher; tone sandhi shown as
  citation or spoken tone, the student's choice. Cantonese (jyutping) is its own language.

## 8. Phases

| Phase | Work                                                                                                                                                                                                         | Repo            |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| R     | Finish TL-205: run ~20 videos per product language (zh-TW, zh-CN, en, …) through Dami, Streamers and deAPI; Apify commercial terms; caption sources for Bilibili / TikTok; caption retention; model licences | this folder     |
| P0    | Web mock: paste link → library hit or "transcript ready · N lines" → assign → student shadows → missed lines in review; the four teacher messages; embed check                                               | trellis-web     |
| P0    | Transcript model, shared library, error codes, source metrics                                                                                                                                                | trellis-backend |
| P0    | Source registry: library first, `youtube-transcript-api`, Dami, Streamers, deAPI for videos without captions; Apify free plan with a daily cap; `TRELLIS_APIFY_TOKEN`                                        | trellis-ai      |
| P1    | Upload path: storage, ASR worker, sentence splitting, script and pronunciation; SRT/VTT import                                                                                                               | all three       |
| P2    | Film-scene picker (pronunciation scoring dropped: owner, 2026-12-21, TL-215 §3)                                                                                                                              | all three       |

## 9. Model licences to check before use

Commercial use is required. Whisper (MIT); SenseVoice / FunASR; g2pW; ckiplab models (often GPL-3.0).
Meta MMS models are usually CC-BY-NC, so not usable for alignment.
