# TL-165 — watch exam device locks and move a paper

- `/admin/exam-devices` (needs `exam-device:read`) and a "Exam devices" section on a timed round's
  page show the same panel: papers locked now, and refused or moved events.
- Both lists are filtered and paged on the server; on phones the filters open in one dialog.
- Moving a paper uses the same dialog as the round's roster.
- Signing someone out stays on their account's "Sign-ins" tab. The server refuses it for the
  emergency recovery account.
