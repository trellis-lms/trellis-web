# TL-185 — [R1] Mistakes notebook across all contexts with retry and jump to the video segment

Jira: [TL-185](https://tama-nguyen.atlassian.net/browse/TL-185). Status: web mock built; the backend comes after Release 1.

| Area     | Impact                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| Screens  | `/learn/mistakes`, `/learn/mistakes/practice`, a note on the released result, sidebar entry                  |
| Code     | `entities/learning/mistakes`, `features/learning/learner/mistakes`, `mistakes` messages                      |
| Store    | New `mistakeRetries`; an exercise attempt keeps its sentence; preview storage version 44                     |
| Player   | The practice page joins the route-scoped player headers in `next.config.ts`                                  |
| Database | None in the mock. The backend needs stored retries and a read model over exam, video and practice-set events |

Rules for the backend:

- Three sources: exams, video sentence exercises and the student's own practice sets.
- An exam question counts as missed only after the result is released with its key shown.
- One right answer fixes an entry; a later miss reopens it.
- The question revision that was missed is the one kept and asked again.
- The server grades every retry and never trusts the client. A client retry id stores one retry once.
- Entries must survive the student leaving a class. The mock keeps them and marks the class as former.
  It does hide exam entries for a student the teacher restricted on a round, because its release
  projection returns nothing then; the backend has to decide that case.
