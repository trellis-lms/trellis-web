# TL-3 — Document review and lesson withdrawal checkpoint

Jira owner: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3).
Related: [TL-44](https://tama-nguyen.atlassian.net/browse/TL-44), [TL-64](https://tama-nguyen.atlassian.net/browse/TL-64).
2026-12-03. Session-only Instructor UI; no real upload, scanner, private download, index or AI access service.

The resource library is now Instructor-specific in mock composition. Actual-ID details show document
review and publication separately, with usage permission, sample safety checks, source/version/hash
metadata behind disclosure, and review history. Upload/resubmit choose typed metadata scenarios;
unsupported formats, pending checks and unknown rights cannot be approved. The separate document
reviewer persona can approve/decline but cannot upload. Instructors can submit/resubmit and link an
approved source to the working course draft, without changing existing published snapshots.

A selected published lesson can be withdrawn with its course, lesson, edition, reason and explicit
confirmation. The access overlay is separate from immutable version and grade history. Read, asset,
search and AI citation statuses in the preview derive from that overlay; stale/late/worker-stopped
scenarios do not restore access. Cleanup status is shown separately. Publication preflight rejects
working drafts that would restore a withdrawn lesson. This demonstrates product states, not backend
revocation enforcement. Authorized Instructor historical views remain available.

Browser checks approved the pending Chinese document as the reviewer, switched back to Instructor,
linked it to the draft, opened that source link in Studio, selected published version 1 and withdrew
a lesson. All four access-preview statuses changed to blocked; at 375px document width stayed within
the viewport. Source review covered unsupported/pending/unknown-rights rejection, capabilities,
actual-ID scope, metadata-only file actions, revision checks and grade preservation. Existing grade
and attempt arrays are never modified by these transitions. No paid-course UI was added.

Full gate passed: contracts, typecheck, zero-warning lint, Prettier, all 76 tooling tests, en/vi/zh
parity (2,506 keys), production build and unchanged bundle thresholds with zero hard failures.
Astryx doctor reported no failures. Native/token purity warnings remain consistent with Studio.
No feature tests under T5, generated edits, runtime API/backend changes or Jira writes.

Commits: `90d0370` (TL-44), `b92586a` (TL-64). I6 integration previews are next.
