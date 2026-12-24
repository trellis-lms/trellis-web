# Astryx, `ui/` and public page composition

Read before building or changing a screen. The rules that must never be broken are in
[AGENTS.md](../../AGENTS.md#astryx-and-ui); this guide has the component map and the reasons.

## Which component

| Need                     | Use                                                | Notes                                                                                                                                                                                                                                                      |
| ------------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button, link button      | `Button` from `@astryxdesign/core/Button`          | `label` is required and is the text (a string, through `t()`); `variant` `primary｜secondary｜ghost｜destructive` (default is `secondary`, so say `primary`); `isDisabled`, `isLoading`, `isIconOnly`, `icon`, `endContent`; with `href` it renders a link |
| Status label             | `Badge`                                            | `variant` `neutral｜info｜success｜warning｜error` plus colours (`blue`, `red`...); `label` is the text; no `size`                                                                                                                                         |
| Icon                     | `Icon` from `@astryxdesign/core/Icon`              | `size` `xsm｜sm｜md｜lg` = 12/16/20/24px; `label` (not `aria-label`) names a meaningful icon                                                                                                                                                               |
| Text, long text, choice  | `TextInput`, `TextArea`, `Selector`                | controlled (`value`, `onChange(value)`), `label` required (`isLabelHidden` to hide it), errors through `status={fieldError(message)}`                                                                                                                      |
| Dialog                   | `Dialog` + `DialogHeader`                          | `isOpen`, `onOpenChange`, `purpose="form"`; body and footer are your own markup                                                                                                                                                                            |
| Toast                    | `useToast()`                                       | `showToast({ body, type: "error" })`; no provider needed                                                                                                                                                                                                   |
| Empty, loading, progress | `EmptyState`, `Skeleton`, `Spinner`, `ProgressBar` | `ProgressBar` needs `label`; we pass `isLabelHidden`                                                                                                                                                                                                       |
| Failed screen            | `ui/feedback/ErrorState`                           | a thin wrapper over `EmptyState`                                                                                                                                                                                                                           |

## Wiring (do not undo it)

- **Cascade layers.** `globals.css` declares `@layer reset, theme, base, astryx-base, astryx-theme, components, utilities;`
  first, and `app/[locale]/layout.tsx` imports it before anything else. Tailwind utilities sit above
  the Astryx layers, so `className="w-full"` on an Astryx component wins. Never import a stylesheet
  above it, and never add an unlayered reset: it would beat every Astryx style.
- **Theme.** `Providers` wraps the app in `<Theme theme={trellisTheme} mode={useThemeMode()}>`.
  `trellisTheme` extends `neutral` with this project's tokens as `var()`s (font, accent, surfaces,
  radii), so Astryx and Tailwind switch light/dark together through the `.dark` class. Its editable
  source is `src/styles/trellisTheme.ts`; `npm exec -- astryx theme build src/styles/trellisTheme.ts`
  generates `trellis.js` and `trellis.css` for SSR-safe first paint. Both app entry points are wired
  in `Providers.tsx` and `globals.css`. Rebuild after changing the source; never hand-edit generated
  theme files. Change tokens in the source or `tokens.css`; never override Astryx tokens on `:root`.
- **Links.** `<LinkProvider component={Link}>` makes every `href` on an Astryx component go through
  next-intl's `Link`. Do not pass `as={Link}`: a Server Component cannot hand a component to a
  Client Component.
- **Icons.** Astryx components are Client Components, and a Server Component cannot pass them a
  plain function (`icon={ArrowRight}` from `lucide-react` fails at runtime). Import icons from
  `@/ui/icons/lucide`, a `"use client"` re-export, and add a name there when you need a new one
  (lint blocks `lucide-react` elsewhere; `import type` is fine).
- **Headings.** The Astryx theme styles `h1-h6`; `globals.css` makes them inherit again so pages keep
  the site's type. Astryx components that render a heading inherit from their container.
- **Motion tokens.** Ours are `--motion-fast|normal|slow` because Astryx also defines
  `--duration-fast` and `--duration-slow`; the `duration-*` utilities keep their names.
- **StyleX.** There is no StyleX compiler in the build, so do not use `xstyle`. Style an Astryx
  component with props first, then `className` with token-backed Tailwind utilities.
- **i18n lint.** Variant-like Astryx props (`statusVariant`, `startIcon`, `width`, `purpose`, `variant`,
  `size`...) are allow-listed as non-copy; `label`, `title`, `description`, `placeholder` are copy and
  must come from `t()`.

Agents: `npm exec -- astryx component <Name>` prints a component's import and props, `astryx docs
<topic>` the guides, `astryx search "<query>"` finds anything.

## Surface layering and width

Two layout mistakes that look unrelated and share one cause: a page deciding for itself what the
shell should decide.

1. **Missing content surface** (Gestalt common region, surface layering). `canvas` is the
   background and `surface` holds content; a header with a surface and a body sitting straight on
   the canvas reads as two different systems. The shared shell wraps every signed-in page's
   `children` in `ui/layout/ContentPanel` (which also renders the page's single `<main>`), so a page
   never sets its own surface and cannot forget one. The same holds for the public `SiteShell`: if
   a public page body needs a surface, it comes from a `Section` `variant`, not ad-hoc `div`s.
   `PageShell` renders a `<section>`; never add another `<main>` inside a shell.
2. **Breakpoint override conflict.** `Container` sets `lg:max-w-10/12`, so `className="max-w-full"`
   loses at `lg` and up: tailwind-merge does not merge classes of different breakpoints. Width comes
   only from `Container width="default | full | narrow"` and the same prop on `PageShell` (default
   `full`, to fill the content panel; public pages pass `default`). The lint rule
   `local/no-container-width-classname` rejects any `max-w-*` or `lg:max-w-*` in `className` on
   `Container` or `PageShell`.

## Action feedback

The result of an action (a save, a grant, a suspension, a failed request) is a toast, never inline text. Call `useMutationFeedback({ success, error })` from `shared/hooks` and
pass its `onSuccess` and `onError` to the mutation; failures are mapped by `getApiErrorMessage`, so
the server's text appears only for validation problems. The position is set once, on each
`ToastViewport` (`useToastPosition`), never per call: the bottom-right corner, and on a phone the top,
so a toast never covers a dialog's buttons. A toast with the same text and tone as one on screen
replaces it instead of stacking. Any other toast goes through
`useAppToast` (`shared/hooks`), never Astryx `useToast` directly (lint enforces it): it renders the
light `ui/feedback/ToastCard` (tone icon, close button and, from `sm` up, a bar that runs out) and hides after
`TOAST_AUTO_HIDE_MS` (3 s), errors included. The card's surface and border come from the `toast`
override in `styles/trellisTheme.ts`. Inline text is only for field
validation (`status={fieldError(...)}` at the field) and for a screen's own state (loading, empty,
failed to load, a version conflict that offers a "load current" action).

## Signed-in page patterns

- **Top bar.** The shell's bar names the page from the area registry (`shell.nav.<labelKey>`), with a
  breadcrumb when the path is nested under an entry. It is `h-14`, the height of the sidebar's brand
  row; the page's own header (title, description, actions) is `PageShell` directly under it. Inside
  the shell, pages use app styling: no marketing heroes and no tinted blocks nested in the panel.
- **Lists of records.** An Astryx `Table` under a toolbar (search, filters, clear), with a row actions
  menu (`MoreMenu`) and an empty state; the name cell holds a real link and `userRowLink` adds the
  pointer shortcut for the whole row. Keyset pages use a "load more" button below the table.
- **Settings.** `ui/layout/SettingsLayout` (section list beside the panel), `SettingsSectionHeader`,
  `SettingsRow` (name and description left, control right) and `SettingsSaveBar`. A section exists
  only when a real setting backs it: admin Settings lists what the backend can change today, and
  `/account` has Profile, Access and Preferences. Results of a save are toasts.

## `src/ui/` (what is ours)

- Grouped by what a component is, one level deep, imported by the full path
  (`@/ui/layout/PageHero`): `primitives/` (IconTile, Prose), `feedback/` (ErrorState, GuideTour,
  ProgressRing), `layout/` (Container, PageShell, Section, SectionHeader, PageHero, CallToAction),
  `card/` (Card, TintCard), `motion/` (InView, TypedText), `icons/` (`lucide.ts`), `lib/` (`cn`).
  Add a group only when three or more components would share it.
- Components take **already-translated** text via props; `ui/` never calls `useTranslations`.
- API conventions: a `XxxPropsDefaults` type + `xxxDefaults` object; `className` on the root element
  merged with `cn()`; variants via `cva`.
- Colours only through semantic tokens (`bg-surface`, `text-fg-muted`, `border-border`).
  Raw values live only in `src/styles/tokens.css`. Tailwind's default palette is removed from the theme.
- Page columns use `Container` (`PageShell` does this), so header, sections and footer share one
  left edge. Check phone width (375px) for every layout: `document.documentElement.scrollWidth`
  must stay 375.

## Page composition (public pages)

One shared recipe for public pages, with the homepage's Astryx-inspired showcase as the explicit variant:

| Band          | Component                                                            | Colour                                                                                       |
| ------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Header/footer | `AppHeader` / `AppFooter`                                            | `bg-surface`, the same for both                                                              |
| Hero          | `ui/layout/PageHero`; home: `features/home/sections/HomeHero`        | `bg-info-subtle`; home uses a centered `surface-warm` panel with corner artwork              |
| Sections      | `ui/layout/Section` + `SectionHeader`                                | `variant` `canvas`, then `surface`, alternating; never two alike in a row                    |
| Closing       | `ui/layout/CallToAction`; home: `features/home/sections/HomeClosing` | `bg-brand` for public pages; home uses a warm neutral panel; once per page, above the footer |

- One card: `ui/card/Card` (`cardVariants` for a card that is a link), `isInteractive` for the hover
  lift. Icons beside a heading sit in `ui/primitives/IconTile`. Figures are type (value over label), not tiles.
- Courses in a grid are the one exception to the card: a frameless video-style tile
  (`features/learning/shared/CourseThumbnail` + `features/marketing/cards/CourseCard`): photo under a corner scrim, the fixture's
  `thumbnailHook` in heavy type, the length as a clock, a play button on hover, then the teacher's
  avatar beside the title. Text over a photo uses `text-on-overlay`, never `text-on-brand`.
- Type scale: hero `h1` `text-4xl md:text-5xl font-bold`, section `h2` `text-2xl md:text-3xl`, card
  `h3` `text-base`/`text-lg`. No arbitrary sizes (`text-[30px]`) and no letter-spacing hacks.
- **Flat only: no gradients, glows, glass or shadows.** Backgrounds are solid tokens (`bg-surface`,
  `bg-canvas`, `bg-info-subtle`, `bg-brand`, the pastel `bg-tint-amber|mint|rose`); depth comes from
  colour blocks, borders and large radii. Bar and ring fills use a solid colour or the same colour
  at lower opacity (`bg-brand/30`).
- Showcase cards are `ui/card/TintCard`: a photo or header on top, a solid pastel body, a large title,
  plain `text-fg` copy and an arrow link. Pass `variant` (`amber|mint|rose|sky`); wrap it in a
  `Link` with `tintCardVariants` when the whole card navigates.
- Time-based motion that must wait until a block is seen (a chat that types, bars that rise) goes
  through `ui/motion/InView` (arms on mount, `visible` on first sight) with the `IN_VIEW_*` classes, and
  `ui/motion/TypedText` / `features/home/components/CountUp` for text and numbers. Blocks are never faded out while
  they wait (only moved or scaled), so a full-page capture shows everything. Never pass a function
  as a child of `InView`: it is a client component and its parent may be a server one.
- Motion: the hero's parts `animate-rise` with `stagger-1..4` (built into `PageHero`); grid items
  below get `reveal` on their `li`; arrows in buttons nudge with `group-hover:translate-x-0.5`.
- `ui/` variant props are `variant` and `size` (allow-listed by the i18n lint rule); a literal
  `tone=` or `padding=` in JSX fails `i18next/no-literal-string`.
