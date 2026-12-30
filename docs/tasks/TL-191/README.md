# Release 1 end-to-end acceptance

**Status: proposed, waiting for the owner's approval (28 Dec 2026).** Nothing below is agreed yet. The
automated part has passed; the manual part has not been run.

## Release 1 is done when

- [ ] The web, backend and AI commits under test are written down, and the web build is a production build
      of the release configuration: the code's default switches (no `NEXT_PUBLIC_FEATURE_*`) and no mocks.
- [ ] The automated path below passes twice in a row on a real backend, desktop and 375 px, and the suite holds
      no `test.fail` any more (each one marks a known defect).
- [ ] The manual list below passes on a real iPhone (Safari) and a real Android phone (Chrome).
- [ ] No open **blocker** (a step of the path cannot be done, work is lost, or someone sees another person's
      data) and no open **major** (the screen says something untrue, or the step needs a way round).
- [ ] Every **minor** defect left open has a line saying why and that the owner accepted it.
- [ ] Every P1 test case is passed, or skipped with a reason and the name of who decided.

The owner decides what is deferred.

## Deliberately outside this acceptance

Security review, role and audit review, sign-in with Google, alerts and runbooks, onboarding of new users,
load and concurrent hand-in, fetching captions for a new video (paid providers), live challenges, guest exam
links, messaging, password recovery, self-registration (it needs a mailbox to verify the address), and the
Vietnamese and Chinese screens (manual only).

## The path and what covers it

Specs are in `e2e/tests/release/`. Last run: 29 Dec 2026, web on `2541059a` (with these specs), backend
`707bf994`; no AI workers were part of it. It passed once there (38 of 38), after passing twice in a row on
web `30828908`.

| Step                                                                                        | Covered by            | State                      |
| ------------------------------------------------------------------------------------------- | --------------------- | -------------------------- |
| Sign in; the app talks to the real backend                                                  | `release-path`        | passes, desktop and 375 px |
| Teacher creates a class, students join by code                                              | `release-path`        | passes, desktop and 375 px |
| Video lesson: watch, say a sentence (self-rated), save words                                | `release-path`        | passes, desktop and 375 px |
| Find the words in Vocabulary; rate them Again, Hard, Good, Easy                             | `release-path`        | passes, desktop and 375 px |
| A card links to the second of its sentence                                                  | `release-path`        | passes, desktop and 375 px |
| Following that link plays the video there                                                   | `release-path`        | passes, desktop and 375 px |
| Self-study video from the menu                                                              | `release-path`        | passes, desktop and 375 px |
| Exam: assign, take with one mistake, publish, close, result, mistake notebook               | `release-path`        | passes, desktop and 375 px |
| Teacher sees only totals of the class's cards, from three students with cards on            | `release-path`        | passes, desktop and 375 px |
| Practise an own item set; reorder or explanation keeps progress; a changed answer resets it | `practice-versioning` | passes (desktop only)      |
| A new version of the exam's item set leaves a handed-in result as it was                    | `release-path`        | passes, desktop and 375 px |
| Another teacher gets 404 on the class and its exam                                          | `release-path`        | passes, desktop and 375 px |

`navigation-smoke` opens every menu entry and home link of a student, a teacher and an administrator.

## Privacy and answer keys on the web side

Checked once on web `30828908` (not repeated on `2541059a`) by a script kept outside the repository, desktop only, as a student before
and after the release of results, the teacher, a guest on an exam link and a signed-out visitor:

- No answer key or explanation reached a student or guest before it was allowed: API answers, page source,
  RSC payload, browser storage. No access or refresh token in any response body or in storage.
- After sign-out, the back button and the next person in the same browser show nothing of the previous one.
- Session and device cookies are `HttpOnly`, `SameSite=Lax`; behind https the session cookie is `__Host-` and
  `Secure`. API answers with a body carry `no-store`.
- The teacher gets no word or rating of a student's review cards. Other people's ids answer 403 or 404.
- No invite or link code reached a referrer, the browser console or the web server's log.

Not judged here: the cache headers of the prerendered page shells and what the backend logs.

## Running it

Needs a real backend with at least one English transcript already stored (none is imported), one teacher and
three or more verified student accounts that share one password. A second teaching account
(`E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`) adds the other-teacher check and the administrator's menu.

```sh
NEXT_PUBLIC_MOCK_DOMAINS=false TRELLIS_RELEASE_BUILD=true TRELLIS_LIVE_ORIGINS=<ws origin of the backend> \
TRELLIS_MEDIA_ORIGINS=<origin of the picture storage> npm run build
TRELLIS_BACKEND_URL=<backend> TRELLIS_SESSION_SECRET=<base64 32 bytes> npm start -- --port <port>

TRELLIS_E2E_REAL_BACKEND=1 TRELLIS_BACKEND_URL=<backend> E2E_BASE_URL=http://localhost:<port> \
E2E_TEACHER_EMAIL=... E2E_TEACHER_PASSWORD=... E2E_LEARNER_EMAILS=a@...,b@...,c@... E2E_LEARNER_PASSWORD=... \
E2E_EVIDENCE_DIR=<folder outside the repository> npx playwright test release/
```

A run only adds data, each record carrying its own mark: classes, lessons, exams, cards, practice sets. It
answers only cards it saved itself. The video player is YouTube's, so the watch steps need a network. The
backend allows five sign-ins a minute per account; the specs wait that out.

Three parts need more than accounts, and are skipped without it:

- Server switches are set in the backend's environment, so no spec changes one. Start the backend once per
  state and run `release/server-switches release/navigation-smoke` against each.
- First accounts: have the backend's setup job create them (`TRELLIS_FIRST_*_EMAIL` and `_PASSWORD`, new
  addresses each run), then give `E2E_FIRST_ADMIN_EMAIL`, `E2E_FIRST_TEACHER_EMAIL`,
  `E2E_FIRST_STUDENT_EMAIL` and `E2E_FIRST_PASSWORD`.
- Mail: a Mailpit beside the backend, `E2E_MAIL_HOST` and `E2E_MAIL_PORT` (465, 587 or 2525) as the backend
  reaches it, and `E2E_MAIL_API_URL`. The run leaves that server saved as the mail setting, so use a stack
  whose mail may point there.

## Needs a person

- Sound: the video and "Listen" play the right stretch, nothing plays aloud by itself, after seeking and after
  locking the screen.
- Microphone: allow, record, hear it back; refuse, and still finish the step. No audio file leaves the device.
- A real phone: the whole path at its width, on-screen keyboard over inputs, sticky buttons on the exam and
  review screens.
- Vietnamese and Chinese wording along the path.
- The video a card's link opens starts playing by itself: decide whether that is wanted.
