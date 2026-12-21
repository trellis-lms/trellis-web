# Source organization

Use capability folders when a domain grows beyond one responsibility. Keep the files needed to
understand one workflow next to each other. Small, cohesive entities can keep their existing file
family at the root; grouping is about ownership, not an arbitrary maximum number of files.

## Current map

| Area                                   | Responsibility folders                                                                                                                                                                                                                                                           |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/entities/instructor/`             | `model/`, `questions/`, `assessmentReview/`, `sessions/`, `grading/`, `groups/`, `learners/`, `videoLessons/`                                                                                                                                                                    |
| `src/entities/learning/`               | `assessment/`, `contentImport/`, `courses/`, `examText/`, `library/`, `preview/`, `revisions/`, `studio/`, `teaching/`, `videoStudy/`; common `learning.constants.ts` stays at the root                                                                                          |
| `src/features/learning/studio/`        | The teacher's home in `home/`; classes in `groups/`; question bank in `questions/`; exam building and the exam catalog in `assessments/`; rounds in `sessions/`, `participants/` and `results/`; grading in `grading/`; students in `learners/`; the activity log in `activity/` |
| `src/features/learning/studio/shared/` | Preview context/provider/model composition in `preview/`; draft/selection workspace hooks in `workspaces/`; the shared rich-field adapter stays at the root                                                                                                                      |
| `src/features/learning/learner/`       | `home/`, `classes/`, `assignments/`, `results/`, `review/`, `video/`, `shared/`                                                                                                                                                                                                  |
| `src/features/video-study/shared/`     | `StudyScreenDemo`: the silent study-screen loop with its animated transcript, used by the home page and as the `/video` hero; plays only while visible, pauses with the tab, shows the poster when autoplay is refused or motion is reduced                                      |
| `src/features/shell/`                  | The signed-in frame: `AppShell`, sidebar, top bar, area switch, account menu, mobile panel; reads `shared/navigation/appAreas.ts`                                                                                                                                                |
| `src/features/admin/shared/`           | Context providers in `providers/`; access commands/dialog/table in `access/`; shared preview presentation in `preview/`; collection/workspace dialog remain common root components                                                                                               |

For example, `entities/instructor/sessions/assessmentSession.types.ts` sits beside its constants,
fixtures, selectors and local transitions. Do not create domain-wide `types/` or `fixtures/` folders
that force every workflow across multiple unrelated directories. Shared composition types can
reference the capability types they assemble without moving those types into a catch-all folder.

## Feature groups

| Group                         | Holds                                                                             | Example                                           |
| ----------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------- |
| `pages/`                      | the screens a route renders (a feature with one screen per audience)              | `notification/pages/NotificationListPage`         |
| `sections/`                   | the bands a page is assembled from                                                | `home/sections/FeatureCards`                      |
| `components/`                 | small pieces used inside the feature                                              | `notification/components/...Badge`                |
| `hooks/`                      | `use*` hooks shared by several screens (a hook one screen uses stays in its file) | `learning/hooks/useDateLabel`, `useDurationLabel` |
| `shared/`                     | helpers, constants and pieces the feature's other groups (or features) use        | `learning/shared/learning.tones`                  |
| `forms/`, `guards/`, `cards/` | named for what they are, when `components/` would be vague                        | `auth/guards/RequireAuth`                         |

`features/learning` is large, so it groups by who uses the screen: `shell/` (navigation frame),
`learner/` (the signed-in learner's screens),
`assessment/` (taking a test), `studio/` (the instructor's screens), `hooks/`, `shared/`. A feature may
import another feature's `shared/` or `hooks/` (a feature may use `learning/hooks/useDurationLabel`); it never
reaches into another feature's `pages/` or `studio/`.

## Adding files

1. Find the existing capability by responsibility, then choose the owning file family.
2. Add a capability folder when the responsibility is distinct; avoid empty scaffolding and
   technical layers that simply duplicate the app's `features/entities/shared/ui` boundaries.
3. Keep imports explicit. Type-only and lazy imports use the full owning path too.
4. Keep `shared/` for reuse across capabilities. Put capability-specific helpers in that capability.
5. Register a newly organized multi-capability root in the `local/source-organization` options in
   `eslint.config.mjs`. Allow a root file only when it is intentionally common to the whole area.

The lint rule checks placement rather than guessing where a file belongs. It rejects new direct
children of registered roots, including forwarding `index.ts` files. Its tooling tests cover
capability placement, explicit root vocabulary, neighboring domains and the original flat layout.
Do not silence it or expand the allow-list to place another business capability at the root.

## Moving an existing family

- Inventory callers, relative imports, dynamic imports, import types and tooling references.
- Move the owning files together. Update imports to the actual new file; do not leave forwarding
  modules or introduce aliases that keep the old layout alive.
- Preserve component exports, client directives, code-splitting boundaries and application routes.
  Feature folders are source organization; `app/` continues to own URLs.
- Update current rules, guides and task impact indexes. Historical verification documents describe
  the source at their referenced commits; use this guide to locate the current implementation.
- Verify module resolution, source equivalence aside from import paths, lint, existing tooling
  tests, contracts, formatting, typecheck and production build/bundle budget. Exercise representative
  lazy screens in the browser after a clean reload. No new feature suite is implied by a move.
