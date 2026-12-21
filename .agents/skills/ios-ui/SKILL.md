---
name: ios-ui
description: Apply Apple iOS Human Interface Guidelines, fluid spring motion, and native iOS UI patterns to Next.js, React, and Tailwind CSS components.
---

## Use this skill when
- Building or styling frontend pages, layouts, modals, or components in Next.js.
- Designing mobile-first web apps or PWAs that require an iOS look and feel.

## Translation Rules (iOS to Next.js)
- **Framework**: Output React Server/Client components using Next.js App Router and Tailwind CSS—never output Swift or SwiftUI.
- **Styling & Depth**: Use translucent backdrops (`backdrop-blur-md bg-white/80 dark:bg-neutral-900/80`), hairline borders (`border-black/10`), and iOS-style rounded corners (`rounded-2xl` / `rounded-3xl`).
- **Typography**: Use system-ui / `-apple-system` font stacks with tight tracking on large display headers.
- **Navigation & Gestures**: Implement iOS-style bottom tab bars, sticky blurred navigation headers, swipeable sheets, and spring physics (using Framer Motion or CSS transitions).


# iOS App Design (Apple HIG)

Apple's HIG is a platform guideline, not a code-based token system: it stresses native consistency, clarity, deference to content, and depth. Design so the app feels like it belongs on iOS.

## Workflow
1. **Brief**: confirm the user goal, primary task, device targets (iPhone sizes, iPad, Dynamic Island), and whether a Figma file / brand system exists. If Figma MCP is connected, read the file first and reuse its components and variables.
2. **Structure**: choose navigation, then screens, then components (below).
3. **Design**: specify layout, type, color, states, and motion using the rules below.
4. **Audit**: run the checklist at the end before handing off. Flag every deviation from HIG and justify it.
5. **Handoff**: output screen specs (layout, spacing, type styles, semantic colors, icons, states, accessibility labels) and implement them as Next.js App Router components with Tailwind CSS.

## Core principles
- **Clarity**: legible text, precise icons, purposeful negative space.
- **Deference**: UI supports content; avoid heavy chrome and decoration.
- **Depth**: use layering, translucency (materials), and motion to convey hierarchy.
- Use system components and behaviors before custom ones. Custom controls need a strong reason.

## Navigation and structure
- **Tab bar** for 3-5 top-level peers (5 max on iPhone; "More" beyond). Always visible; never use for actions.
- **Navigation stack** (back chevron + large title) for hierarchical drill-down. Support the edge-swipe back gesture; never break it.
- **Sheets/modals** for self-contained tasks; provide a clear Cancel/Done. Prefer detents (medium/large) over full-screen takeovers.
- **iPad**: use a sidebar / split-view layout (e.g. `md:grid md:grid-cols-[320px_1fr]`) rather than a stretched phone layout; support multitasking and rotation.
- Menus, context menus, and swipe actions for secondary actions; keep destructive actions confirmed via action sheet or red role.

## Layout
- Respect **safe areas** and layout margins (16pt default horizontal on iPhone). Never place controls under the home indicator or Dynamic Island.
- **Touch targets >= 44x44 pt**.
- Use an 8-pt-ish spacing rhythm (4/8/12/16/20/24). Align to system margins; use readable content width on iPad.
- Design for all iPhone sizes and both orientations where sensible; use adaptive layout (size classes), not fixed frames.

## Typography
- Font: San Francisco cannot be loaded on the web; use the system stack `font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (Tailwind `font-sans` configured accordingly), which renders SF on Apple devices.
- Emulate **Dynamic Type** with rem-based sizes (never fixed px) so text scales with the user's browser/OS font size. Map styles to Tailwind classes or theme tokens (e.g. `text-[2.125rem]` for Large Title, `text-[1.0625rem]` for Body).
- Default styles (at default size): Large Title 34, Title 1 28, Title 2 22, Title 3 20, Headline 17 semibold, Body 17, Callout 16, Subhead 15, Footnote 13, Caption 1 12, Caption 2 11.
- Minimum practical size ~11pt; body 17pt. Layouts must survive the largest accessibility sizes (wrap, stack vertically, never truncate essential text).
- Web typography scale (enforced in `app/globals.css` `@layer base`): H1 `24–30px` mobile / `32–36px` desktop (`40–64px+` landing); H2 `20–24px` mobile / `24–30px` desktop; H3 `18–20px` mobile / `20–24px` desktop; Body `16px`; Inputs `16px` on mobile (prevents iOS Safari auto-zoom); Buttons/Nav `14–16px`; Captions/Microcopy `12–14px`.

## Color
- Emulate **semantic system colors** with CSS variables (e.g. `--label`, `--secondary-label`, `--system-background`, `--secondary-system-background`, `--separator`, `--tint`) defined for light and dark (`prefers-color-scheme` / `.dark`) and `prefers-contrast: more`, exposed as Tailwind theme colors. Never hard-code one-off hex values in components.
- One accent/tint color for interactive elements; do not rely on color alone to convey meaning.
- Contrast: 4.5:1 for body text, 3:1 for large text and UI glyphs. Design Dark Mode from the start (elevated surfaces get lighter, not shadows).

## Iconography and imagery
- SF Symbols are not licensed for web use; use `lucide-react` (or Heroicons) as the SF Symbols stand-in. Match stroke weight to adjacent text (e.g. `strokeWidth={1.75}`), size icons in `em`/rem to scale with text, and give meaningful icons an `aria-label` (decorative ones `aria-hidden`). PWA/app icons: no text-heavy icons.
- Images: provide @2x/@3x or vector assets; avoid text baked into images.

## Components (prefer native)
Navigation bar, Tab bar, Toolbar, List/Inset grouped list, Form, Button (filled/tinted/gray/plain; prominent for one primary action per view), Toggle, Picker, Segmented control, Search (searchable), Alert, Action sheet, Sheet, Menu, Context menu, Progress/Activity indicator, Widgets, Live Activities, Dynamic Island, Share sheet.

## Interaction, motion, feedback
- Gestures: standard only (tap, swipe, long-press, pinch); always give a visible alternative to custom gestures.
- Motion: purposeful, interruptible, springy; respect **Reduce Motion**.
- Haptics: use system haptic feedback sparingly to confirm; never as the only feedback.
- Loading: show skeleton/placeholder or progress; support pull-to-refresh on lists.

## States to always design
Default, pressed, disabled, loading, empty, error (with recovery action), offline, success, first-run/onboarding, permission-denied.

## Platform conventions
- Request permissions in context, with a pre-prompt explaining why; handle denial gracefully.
- Sign in with Apple when offering third-party sign-in; support Face ID/Touch ID, Passkeys.
- Onboarding minimal; let users in fast. Avoid custom back buttons, hamburger menus, and Android-style FABs/snackbars.
- Localization: allow text expansion (~30%), support RTL (mirror layouts, not media/numbers).

## Accessibility (non-negotiable)
VoiceOver labels/traits/order, Dynamic Type, Bold Text, Increase Contrast, Reduce Motion/Transparency, Voice Control, targets >= 44pt, no color-only meaning.

## Pre-handoff checklist
- [ ] Native navigation pattern, back-swipe intact
- [ ] Safe areas and 44pt targets respected
- [ ] Dynamic Type text styles; tested at largest sizes
- [ ] Semantic colors; Light + Dark verified; contrast passes
- [ ] Icons (lucide-react) labeled or `aria-hidden`; one primary action per screen
- [ ] All states designed (empty/error/loading/offline)
- [ ] iPad / orientation behavior defined
- [ ] VoiceOver order and labels specified

Source: Apple Human Interface Guidelines (developer.apple.com/design/human-interface-guidelines). Verify current values there; guidelines evolve with each iOS release.
