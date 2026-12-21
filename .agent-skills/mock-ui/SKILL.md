---
name: mock-ui
description: >
  Build a screen mock in trellis-web that looks finished and still obeys the repo's rules: entity
  fixtures instead of handlers, semantic tokens only, i18n keys for every piece of copy, the
  app -> features -> entities -> shared -> ui direction. Use when asked to mock up a page, a flow
  or a dashboard from a screenshot or a description, before any backend endpoint exists.
---

# Mock a screen in trellis-web

For Admin screens, apply [Admin UI content guidelines](../../docs/guide/admin-ui-content.md): lead
with user impact and contextual actions, and put permission-scoped diagnostics behind progressive
disclosure. Keep developer simulation controls separate from product workflows.

A mock here is production code with fixture data behind it, not a throwaway. It ships through the
same gates as a feature (`npm run typecheck && npm run lint && npm run i18n:check`), so build it the way the
repo builds features. The rules are in `../../AGENTS.md`; this skill is only the order of work and
the choices that need judgement.

The worked example is the learning (LMS) mock: five screens, one entity, one shell. Read
[`references/learning-mock.md`](references/learning-mock.md) before starting — it has the layout
recipes, the component inventory and the mistakes that cost time the first time round.

---

## Multi-agent compatibility

Everything here is Markdown plus `npm` commands. No agent-specific step.

---

## 0. Map the business chain before any screen

A mock is only worth building as a step of a chain someone actually runs (for example: the teacher
creates a class, the student joins with a code, the teacher assigns an exam, the student takes it,
the teacher grades and publishes, the student reads the result). Before writing a screen, write down:

- which step of which chain it is, and who uses it (teacher or student);
- where its data comes from, and which later screen reads what it writes;
- that both sides read the **same** mock store. A student page on its own fixture next to a
  teacher page on the preview store breaks the chain, even if both look finished.

If a screen is not a step of any chain, do not build it; if an existing one is not, remove it or
hide it behind a flag. The current chains are in `docs/tasks/TL-203/business-flows-plan.md`.

## 1. Decide what is data and what is copy

This decision shapes everything after it, and it is the one most often got wrong.

- **Copy** — labels, headings, buttons, empty states, aria-labels, placeholders. Goes through
  next-intl in all three locales. `i18next/no-literal-string` is an **error**, so there is no
  "add i18n later": a literal in JSX fails lint.
- **Data** — course titles, user names, file names, question text, tags. Goes in the fixture and
  stays in its own language. It is content, not chrome, and translating it would be wrong.

A number that appears inside a sentence is copy with a placeholder (`"Lesson {number}: {title}"`),
never string concatenation.

## 2. Model the entity first

Choose the owning capability folder before creating a file. For a small single-capability entity,
use `src/entities/<domain>/`; for a growing domain use `src/entities/<domain>/<capability>/`,
for example `instructor/sessions/` or `learning/library/`. Keep the related file family together;
do not flatten a new capability into the domain root or scatter it into global types/fixtures folders.
Follow [source organization](../../docs/guide/source-organization.md) and register newly organized
multi-capability roots in `local/source-organization`. Use three files, no API layer:

| File               | Holds                                                                     |
| ------------------ | ------------------------------------------------------------------------- |
| `<d>.constants.ts` | enum-like `as const` objects; **every value is also an i18n key segment** |
| `<d>.types.ts`     | UI-shaped read models, not the backend's entities                         |
| `<d>.fixtures.ts`  | the sample content, typed by the file above                               |

No `<d>.api.ts` / `<d>.queries.ts` and no `mocks/<d>.handlers.ts`: there is no endpoint to answer
yet. Say so in the fixture file's header comment, and name what replaces it when the contract
lands. Add handlers only when the mock has to exercise loading, error or empty states over HTTP.

Values are camelCase (`notStarted`, `selfPaced`) so `t(\`states.${value}\`)` resolves.

## 3. Build the frame before the screens

One shell component in `features/<f>/shell/`, owning the sidebar, the top bar and the nav config.
Screens render only their own content. Nav entries whose screen does not exist yet render as inert
rows (`aria-disabled`, muted, a "coming soon" title) — never a link to a 404.

## 4. Write the screens outside-in

Page layout, then sections, then the small pieces. Controls come from Astryx — read the props with
`npm exec -- astryx component <Name>` before using one (`Button`, `Badge`, `TextInput`, `Selector`,
`EmptyState`, `ProgressBar`, `Dialog`...). Reach for `ui/` only for what Astryx does not have, and
add a component there only when it is genuinely app-agnostic (the layout bands, `TintCard`,
`ProgressRing`), following the `ui/` conventions in `docs/guide/astryx-ui.md` — `XxxPropsDefaults`, `className`
on the root, no `useTranslations` inside `ui/`. Icons come from `@/ui/icons/lucide`, never from
`lucide-react` directly.

Colour, spacing, radius, motion and z-index come from tokens only. If a screenshot shows a colour
the tokens do not have, use the nearest semantic token rather than adding a value — adding a token
is a separate, deliberate change to `tokens.css` plus `globals.css` plus `docs/guide/design-tokens.md`.

## 5. Routes last

`app/[locale]/<path>/page.tsx` renders the feature and nothing else; add the paths to `ROUTES`.

**Nested layouts compose.** A child `layout.tsx` cannot remove its parent's chrome. A screen that
needs focus mode (an exam, a checkout, a full-screen editor) belongs **outside** the shell's
segment, not inside it with a layout that returns `children`.

A detail route with no backend renders the one sample record whatever the parameter is. Say that
in a comment on the route so nobody looks for the lookup.

## 6. Run the gates, then look at it

```bash
npm run typecheck && npm run lint && npm run i18n:check
```

Then run the dev server and open **every** route. A mock that was never rendered is not done:
layout nesting, overflow and empty branches only show up on screen. Check 375px and dark mode —
tokens handle the colours, multi-column layouts do not handle themselves.

## 7. Mistakes that reached the owner (do not repeat)

- **A script that writes messages failed and nobody noticed**, so the page showed raw keys
  (`teaching.classes.tabs.active`). Run Python with `python3 -X utf8` (Vietnamese text in a heredoc
  breaks the default encoding), stop on a non-zero exit, and run `npm run typecheck` (it catches
  missing keys) before you open the page.
- **A sidebar link crossed areas.** The teacher's Messages pointed at `/learn/messages`, so one
  click switched to the student area. Every nav `href` must sit under a route prefix of its own
  area in `appAreas.ts`.
- **Rows with many actions overlapped** (status, progress, three buttons). Give a row explicit
  grid columns and let the actions wrap onto their own line below `sm`. Check the longest
  Vietnamese labels at 375px and at desktop width.
- **Hand-rolled overlap.** Negative-margin avatar stacks and rings drew text over avatars. Use
  plain gaps.
- **Screens built without the business.** Courses, study packs and a static analytics page were
  mocked for a product that has no courses. See section 0.
- **Copy register.** Vietnamese copy uses one glossary (học sinh, đề thi, lần giao đề, giao đề,
  chấm, công bố) and reads academic, not translated. Avoid "học viên", "phiên", and "tham chiếu".
- **A player that never loaded.** The YouTube player is allowed only on paths named in the
  route-scoped CSP of `next.config.ts`, and a browser keeps the first document's policy across a
  client-side navigation. A new page that embeds the player needs its path in that rule
  (`youtube.constants.ts`) and links into it that load a new document.
- **Date fields in UTC.** A `DateTimeInput` edits the viewer's wall clock: convert with
  `toLocalWallClock` / `localWallClockToUtc` (`shared/lib/wallClock.ts`), never by slicing an ISO
  string, or the field and the page show different hours.
- **Shell chrome at 375px.** Check the top bar on every new detail page at phone width; the fix for
  a wrapped trail goes in `AppTopBar`, not in the page.
