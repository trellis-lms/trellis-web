# TL-124 — Admin shell profile and scrolling checkpoint

Jira: [TL-124](https://tama-nguyen.atlassian.net/browse/TL-124).
Owner-requested correction on 2026-12-03, following P5 `166abcc`.
Branch: `feat/TL-124-admin-content-mock`.

The Admin header now includes an accessible Astryx profile icon linking to the existing localized
account page. The shell fills the dynamic viewport: its preview banner and header remain in place,
the sidebar stays beside the page, and page content scrolls in its own named, keyboard-focusable
region. Long desktop menus remain reachable through the sidebar navigation's internal scroll area.
Navigation resets the content scroll position; the mobile Menu stays on the right.

Browser checks: desktop content scrollTop changed from 0 to 426 while window.scrollY stayed 0,
header top stayed 33 and sidebar top stayed 97. At 375×812 the document width was 375 and document
height 812, with profile and Menu contained in the header. The mobile menu opened, selecting teaching
materials reset content scrollTop to 0, and the profile link opened the real account screen.
No account data or permissions were modified. Existing fixture/scope behavior is unchanged.

Validation: typecheck, zero-warning lint, formatting, locale parity (1,812 keys), existing tooling
tests, contracts, production build and unchanged bundle thresholds. This is a shell correction;
Instructor work resumes afterward and Admin P6 remains deferred.
