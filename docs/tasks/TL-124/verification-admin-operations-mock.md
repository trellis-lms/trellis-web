# Operations and product-oriented Admin UX — verification

Jira: [TL-124](https://tama-nguyen.atlassian.net/browse/TL-124),
[TL-131 — [ADM-007] Expose safe event operations and worker health](https://tama-nguyen.atlassian.net/browse/TL-131).

Observed 2026-12-02. Parent: owner-committed P2 `a656dcf`. This phase adds local operations UI and
the owner's requested business-oriented UX review across the implemented Admin portal. No actual
event recovery, worker, synchronization, authorization or reporting API has been added.

## Routes

All paths below use the `/[locale]/admin-preview/operations` prefix. Auth mocks and the existing
protected parent remain required; the owner-requested removal of NODE_ENV guards is preserved.

| Path                     | Product purpose                                                                     |
| ------------------------ | ----------------------------------------------------------------------------------- |
| `/events`                | Processing activity by feature, status, user impact and next action                 |
| `/events/[eventId]`      | Inspect an affected feature and request an authorized retry                         |
| `/dead-letters`          | Failed processing and recovery already requested                                    |
| `/jobs`, `/jobs/[jobId]` | Recovery status, timeline, history and result                                       |
| `/health`                | Affected features, pending work, missing information and next steps                 |
| `/projections`           | Data synchronization; up-to-date/outdated/in-progress counts and contextual actions |

Internal route and domain names remain stable. Product text says data synchronization, retry
processing, update search results and synchronize documents. Read model/index versions, event IDs,
consumer names, safe allowlisted payload metadata and correlation references appear only in
collapsed technical details with the diagnostics capability.

## Behavior and access

- Replay creates one queued job; explicit demonstration controls advance it to running and then
  completed/failed. Queue acceptance does not claim successful recovery.
- Successful replay marks the event delivered and increments attempts; failure keeps it available
  for review and preserves its error/history. Completed deliveries cannot be replayed again.
- Existing queued/running work blocks another recovery for the same resource. Pending dialog submits
  are guarded. Only the supported recovery kind is accepted for each synchronization resource.
- Search supports updating search results, learning progress supports restoring displayed progress,
  and the document library supports document synchronization. Already synchronized resources show
  no action; active work links to progress. Failed work retains the previous data revision.
- The authoritative fixture transition checks capability, scope, target state, reason and explicit
  confirmation. Model refs serialize local transitions; they are not copies of live server state.
- Read, retry, synchronization and technical diagnostics are separate preview capabilities. The
  organization-management preset has neither recovery nor diagnostics. The technical preset can
  inspect evidence but cannot recover. Runtime permission contracts are unchanged.
- Audit records queue/start/outcome with reason and correlation. Existing audit, dashboard counts
  and attention links compose from the same models. Worker health stays independent of recovery.
- Missing monitoring is shown as unavailable, not healthy/zero. An unavailable scoped worker also
  makes its scoped summary unavailable. A healthy service report does not claim pending work has
  finished or all displayed data is synchronized.

## Browser review

Reviewed the complete visible Admin navigation in Vietnamese, English and Chinese: dashboard,
users, roles, permissions, assignments, organizations, cohorts, courses, activity, privacy,
settings, feature availability, announcements and operations. Reviewed all five operations lists
and fixture event/job detail patterns. No unresolved translation keys appeared in these checks.

Verified through UI actions:

- Correlation search found one event before the content redesign; specialist search retains it.
- Required confirmation rejected an incomplete replay request while preserving its reason.
- Replayed `event-101`: queued → running → success, attempts 5 → 6, delivered state and no replay action.
- Replayed `event-104`: running → failure, attempts 4 → 5, retained failure and available retry.
- Requested search synchronization, followed its queued/running/success state, and returned to
  synchronization: counts changed from 1 synchronized/2 outdated to 2 synchronized/1 outdated.
- Requested library synchronization: its action became a progress link, with one in-progress item.
- The scenario panel can simulate missing progress information so the supported restore-progress
  action can also be reviewed. Recovery updates the displayed revision without changing the source revision.
- Organization admin had zero recovery buttons and zero technical sections. Technical operator
  could expand diagnostic versions while still having no recovery action.
- Tested the 375px dark synchronization list and Chinese confirmation; page scroll width was 360px
  including its scrollbar, and dialog bounds were x=16/right=344. The responsive list keeps impact
  and actions readable without a horizontally scrolling synchronization table.
- Unavailable monitoring hid metric values and worker rows, preserving an explicit unknown state.
- Mobile Menu remains on the right. Desktop/tablet header and menu behavior from P2 are retained.

The existing root locale layout can emit a development-only React warning about its inline theme
script during client locale changes. Direct reload clears the overlay; this phase does not modify
that root script. Locale content itself rendered correctly.

## Content audit and changed areas

The [content audit](review-admin-product-language.md) records the initial problems and corrections.
The [reusable guideline and glossary](../../guide/admin-ui-content.md) is linked from the mock UI skill.
It applies to the remaining AI/data mock phases as well; those screens are not implemented here.

| Files or area                                                                                                    | Screens affected                                                                          |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `src/entities/adminOperations/adminOperations.{constants,types,fixtures,preview}.ts`                             | Operations read models, recovery lifecycle and supported actions                          |
| `src/features/admin/operations/*.tsx`                                                                            | Five operations views, event/job details, safe request dialog, status and navigation      |
| `src/app/[locale]/(protected)/(admin-preview)/admin-preview/operations/**/page.tsx`                              | Seven thin operations routes                                                              |
| `src/features/admin/shared/AdminOperationsProvider.tsx`, `AdminTechnicalDetails.tsx`, `PreviewScenarioPanel.tsx` | Shared fixture model, diagnostic disclosure and isolated demonstration controls           |
| `src/features/admin/shell/AdminPreviewEnvironment.tsx`, `AdminPreviewShell.tsx`                                  | Provider lifetime, reset, operation navigation and active state                           |
| `src/entities/identityAdmin/identityAdmin.{constants,fixtures,preview}.ts`                                       | Preview capabilities and responsibility presets                                           |
| `src/features/admin/overview/AdminOverviewPage.tsx`                                                              | Human-readable attention links and recovery visibility                                    |
| `src/features/admin/compliance/AdminAuditPage.tsx`, `AdminPrivacyPage.tsx`                                       | Human-readable affected items, technical IDs collapsed, failed recovery audit outcome     |
| `src/features/admin/shared/AccessActionDialog.tsx`, `WorkspaceActionDialog.tsx`                                  | Account/session/role/course/settings/announcement consequences before confirmation        |
| `src/features/admin/users/AdminUserDetailPage.tsx`                                                               | Technical account ID disclosure                                                           |
| `src/shared/constants/routes/adminPreview.routes.ts`                                                             | Typed operations routes                                                                   |
| `src/i18n/messages/{en,vi,zh}/{adminAccess,admin}.json`                                                          | Navigation, titles, forms, states, feedback and business glossary across existing screens |
| `.agent-skills/mock-ui/SKILL.md`, `docs/guide/admin-ui-content.md`, this task's documents                        | Future-screen UX rules, audit, verification and impact index                              |

The owner's Vietnamese JSON wording was preserved, including announcement and operations copy.
The incomplete JSON prefix was reconstructed and new required keys merged; the saved user fragment
was compared recursively with the resulting document to ensure every edited value was retained.

## Verification and limitations

Contracts, TypeScript, ESLint, formatting, locale parity, 76 existing tooling tests, production build
and bundle budget pass. No feature tests were added under T5. Astryx doctor reports 12 pass, zero
failures and one advisory about native semantic layout/token utilities permitted by the repository.
Bundle budget reports zero hard failures; soft warnings and routes missing from the baseline remain.
No dependency, theme, palette, generated contract or bundle budget was changed.

All recovery is illustrative. Automatic retries, cancellation after queueing, reporting submission,
live worker monitoring, durable concurrency/idempotency and backend authorization remain runtime
integration work. The UI does not invent these services or promise a recovery completion time.
