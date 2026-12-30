/**
 * The sample learner's story on the throwaway database: the video, some saved words at different stages of
 * review and a week of study. ONBOARDING_DB names that database's container.
 */
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEARNER, VIDEO_ID, WEB, open } from "./stage.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DB = process.env.ONBOARDING_DB;
if (!DB) throw new Error("ONBOARDING_DB is required.");

export function sql(statements) {
  const args = ["exec", "-i", DB, "psql", "-v", "ON_ERROR_STOP=1", "-U", "trellis", "-d", "trellis", "-At"];
  return execFileSync("docker", args, { input: statements, encoding: "utf8" }).trim();
}

const USER = `(select id from users where email='${LEARNER}')`;
const CARD_LEARNER = `(select learner_id from review_card where surface='毎朝')`;
/** Card and progress rows name the learner profile, mistakes name the account. */
const PROFILE = () => sql(`select ${CARD_LEARNER};`);

const WORDS = [
  ["毎朝", "every morning", "毎朝、ここでコーヒーを飲むんだ。", 10200],
  ["笑顔", "smile", "お店の人は、いつも笑顔で迎えてくれるんだ。", 14400],
  ["電車", "train", "窓から電車を見るのが好きなんだ。", 19400],
  ["迎える", "to welcome", "お店の人は、いつも笑顔で迎えてくれるんだ。", 14400],
];

const forget = (
  where,
) => `delete from mistake_event where item_id in (select id from mistake_item where ${where});
delete from mistake_item where ${where};`;

/** Ids of the film video's transcripts, by language. */
export function transcriptIds() {
  const rows = sql(`select t.requested_language, t.id from video_transcript t
    join video_source s on s.id = t.video_source_id where s.youtube_video_id = '${VIDEO_ID}';`);
  return Object.fromEntries(rows.split("\n").map((row) => row.split("|")));
}

export async function prepare() {
  sql(execFileSync("python3", [join(HERE, "seed.py")], { encoding: "utf8" }));
  sql(`update users set display_name = 'Sample Learner' where id = ${USER};`);
  const { browser, page } = await open();
  const send = (method, path, body) =>
    page.evaluate(
      async ([m, p, b]) =>
        (
          await fetch(p, {
            method: m,
            headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() },
            body: JSON.stringify(b),
          })
        ).status,
      [method, `${WEB}${path}`, body],
    );
  for (const key of ["welcome", "start", "tour", "review"])
    await send("PUT", `/api/me/guides/STUDENT/${key}`, { enabled: false });
  for (const [surface, meaning, sentence, startMs] of WORDS) {
    const source = { videoId: VIDEO_ID, sentence, startMs, endMs: startMs + 3000 };
    const status = await send("POST", "/api/review/words", { language: "ja", surface, meaning, source });
    if (status >= 300) throw new Error(`Could not save a sample word: ${status}`);
  }
  await browser.close();
  const learner = PROFILE();
  sql(`update review_card set state = 'LEARNING', stability = 2.3, difficulty = 2.1, reps = 1,
      last_reviewed_at = now() - interval '1 hour', due_at = now() - interval '1 hour',
      created_at = now() - interval '2 days' where learner_id = ${learner} and surface = '毎朝';
    update review_card set state = 'REVIEW', stability = 3.1, difficulty = 6, reps = 3, lapses = 1,
      scheduled_days = 3, last_reviewed_at = now() - interval '3 days', due_at = now() - interval '2 hours',
      created_at = now() - interval '9 days' where learner_id = ${learner} and surface in ('笑顔', '電車');
    insert into video_study_day(id, learner_id, study_date, watched_ms, created_at, updated_at)
      select nextval(pg_get_serial_sequence('video_study_day', 'id')), ${learner}, current_date - d, ms,
        now() - d * interval '1 day', now() - d * interval '1 day'
      from (values (6, 720000), (5, 900000), (4, 660000), (3, 1080000), (2, 840000), (1, 960000), (0, 540000))
        as v(d, ms)
      on conflict do nothing;
    insert into practice_study_day(id, learner_id, study_date)
      select nextval(pg_get_serial_sequence('practice_study_day', 'id')), ${learner}, current_date - d
      from generate_series(0, 6) as d
      on conflict do nothing;
    delete from mistake_paper where learner_id = ${USER};
    ${forget(`learner_id = ${USER}`)}`);
}

/** Takes back what one capture run did, so the next run starts from the same story. */
export function reset() {
  const learner = PROFILE();
  const made = `learner_id = ${learner} and (card_type = 'SENTENCE' or surface = '喫茶店')`;
  sql(`delete from video_practice_answer where learner_id = ${learner};
    ${forget(`learner_id = ${USER} and source = 'VIDEO'`)}
    delete from review_card_source where card_id in (select id from review_card where ${made});
    delete from review_log where card_id in (select id from review_card where ${made});
    delete from review_card where ${made};`);
}

/** Runs `work` while only the word saved on screen is up for review. */
export async function onlyTheSavedWord(work) {
  const others = `learner_id = ${PROFILE()} and surface <> '喫茶店'`;
  sql(`update review_card set suspended_at = now() where ${others};`);
  try {
    await work();
  } finally {
    sql(`update review_card set suspended_at = null where ${others};`);
  }
}
