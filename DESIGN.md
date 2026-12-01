---
name: Krafitt
description: The lifter's training logbook, made precise. Ruled paper, ink, one highlighter and a red pen.
colors:
  paper: "#f7f8f6"
  sheet: "#ffffff"
  sheet-tint: "#eceff1"
  rule: "#d5dce1"
  ink: "#0f1720"
  pencil: "#55606c"
  highlighter: "#ffe14d"
  highlighter-deep: "#ffd60a"
  on-highlighter: "#0f1720"
  ballpoint: "#1f5fd6"
  on-ballpoint: "#ffffff"
  banked: "#12804f"
  banked-ink: "#0d7046"
  on-banked: "#ffffff"
  red-pen: "#d1273c"
  on-red-pen: "#ffffff"
  draft: "#f08a00"
  draft-ink: "#9a5200"
  on-draft: "#1a0e00"
  paper-dark: "#0c0e11"
  sheet-dark: "#14171c"
  sheet-tint-dark: "#1c2027"
  rule-dark: "#2a3039"
  ink-dark: "#f1f3f5"
  pencil-dark: "#9aa4af"
  ballpoint-dark: "#7ea8ff"
  banked-dark: "#3ddc97"
  red-pen-dark: "#ff6474"
  draft-dark: "#ffa94d"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 68"
  display-hero:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3.4rem, 9vw, 4.5rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 68"
  figure:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 650
    letterSpacing: "-0.005em"
    fontFeature: "'tnum' 1, 'zero' 1"
    fontVariation: "'wdth' 88"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    letterSpacing: "-0.005em"
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "0.09em"
    fontVariation: "'wdth' 112"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  ruling: "28px"
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  row: "48px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
  button-ghost:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-danger:
    backgroundColor: "{colors.red-pen}"
    textColor: "{colors.on-red-pen}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-done:
    backgroundColor: "{colors.banked}"
    textColor: "{colors.on-banked}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
  button-stacked:
    rounded: "{rounded.md}"
    height: "48px"
    width: "100%"
  field:
    backgroundColor: "{colors.sheet-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
  field-focus:
    backgroundColor: "{colors.sheet}"
  card:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.lg}"
    padding: "16px"
  badge-active:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.on-highlighter}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "6px 10px"
  nav-link-active:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.on-highlighter}"
    rounded: "{rounded.md}"
    padding: "6px 10px"
  set-number-live:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.on-highlighter}"
    typography: "{typography.figure}"
    rounded: "{rounded.md}"
---

# Design System: Krafitt

## Overview

**Creative North Star: "Cuaderno de entreno" (the training logbook)**

Krafitt is the lifter's logbook made precise: today's page already open, last time in pencil beside this time in ink, the record marked with highlighter. Every screen is a white sheet lying on cool ruled paper. Type and figures are written in blue-black ink; the one thing you are doing right now is under a yellow highlighter stroke; what went down, was missed or is about to be deleted is in red pen. In dark mode the notebook turns to black paper and white gel ink, and the highlighter stays the same highlighter.

The density is a working log's, not a dashboard's: tables of sets in 48px rows, 1px rules between them, numbers in a tabular condensed cut so columns line up. Depth is physical and modest: a sheet casts a soft, cool, offset shadow onto the page and lifts 2px when it can be pressed. Motion is the pen's: a highlighter stroke drawing left to right, a page head settling once per navigation, a modal arriving in 140ms. Nothing glows, nothing pulses.

The world refuses the black-and-neon "beast mode" dashboard and the soft wellness card stack.

**Key Characteristics:**
- Ruled-paper page (a faint hairline every 28px) under white sheets with 1px rules.
- One family, Archivo, driven by its width axis: condensed for names and numbers, wide for column labels.
- Ink is the only solid primary block; the highlighter is the only "you are here".
- Signed deltas in green (up) and red (down), written small beside the figure they qualify.
- Light and dark are two notebooks, not an inverted palette.

## Colors

A cool paper-and-ink neutral set, carried by one highlighter fill and three pens: ballpoint blue, red and green.

### Primary
- **Logbook Ink** (ink): type, figures, and the solid block of every "go" action. In dark mode it becomes white gel ink (ink-dark) and the primary block turns white with it, so it is always the heaviest thing on screen.
- **Highlighter Yellow** (highlighter): a fill laid *behind* ink, only ever where you are: today, the set being logged, the current week on the rail, the active nav item, an active status badge, a record, text selection. Highlighter Deep (highlighter-deep) is its denser second stroke.

### Secondary
- **Ballpoint Blue** (ballpoint): everything that must be read *as a colour*: links, focus rings (3px outline, 2px offset), the border of the field being typed in, the text caret.

### Tertiary
- **Red Pen** (red-pen): down, missed, wrong, destructive. Negative deltas, invalid field borders, delete menu rows, the hover of a remove ×, and the only filled destructive button.
- **Banked Green** (banked, with banked-ink for small type on light sheets): a set already owned and a number that went up. The finished-routine readout and the "found" search tile are the only green fills.
- **Draft Orange** (draft, with draft-ink for small type): "not finished with this yet": a day edited and not saved, a set that was a grind. Only a rule, a fill with on-draft text, or draft-ink type.

### Neutral
- **Cool Paper** (paper): the page background, ruled with the faint grid line (rule hue at 20% in light, 9% in dark).
- **White Sheet** (sheet): cards, ghost buttons, focused fields, the floating bottom bar.
- **Sheet Tint** (sheet-tint): resting fields, hover fills on icon buttons and menu rows, empty progress steps.
- **Blue-Grey Rule** (rule): every 1px border and divider, and the scrollbar thumb.
- **Pencil** (pencil): secondary text, last-time notes, placeholders, inactive nav.

### Named Rules
**The Mark Fills, Accent Speaks Rule.** Highlighter yellow is never text and never a hairline; it sits behind ink with on-highlighter type. Anything that has to be read as colour on its own is ballpoint blue.

**The One Highlighter Rule.** On any screen there is one live highlighter moment, the thing being done now. In the logger it is the live set row, and it moves down the page as sets are saved.

**The Ink Block Rule.** Ink is the only solid primary block. Red fills only the destructive button; green fills only a finished readout; neither is ever a large surface.

## Typography

**Display Font:** Archivo (variable, wdth axis; fallback ui-sans-serif, system-ui)
**Body Font:** Archivo
**Label Font:** Archivo, widened

**Character:** One family doing the work of three through its width axis: pulled to 68% and 800 weight for the names a lifter typed, 88% and tabular for weights and reps, 112% and tracked caps for column heads. Athletic without shouting.

### Hierarchy
- **Display** (800, 3.75rem on page heads, 0.92 line-height, wdth 68%): the day name on Today, routine, workout and profile names, page titles. Set in the case the user typed it. The landing headline uses the hero size (3.4rem mobile, 4.5rem from sm).
- **Figure** (650, wdth 88%, tabular + slashed zero): every weight, rep, set number, total and delta. 1.125rem in set inputs, 1.25rem for set numbers, 1.5rem in ledger totals.
- **Title** (700, 1.125rem): sub-headings inside long-form legal prose and card headers.
- **Body** (400 to 500, 0.875rem on phones, 1rem from md): field values, descriptions, rows. Long-form prose held to 68ch at 1.65 line-height.
- **Button** (600, 0.9375rem, -0.005em): every button label, sentence case.
- **Label** (650, 0.6875rem, 0.75rem from md, 0.09em tracking, uppercase, wdth 112%): column heads and section labels in pencil, and badge text.

### Named Rules
**The Column Head Rule.** Uppercase exists only in the small widened label. It heads a column or a section of a sheet; it is never a kicker stacked above a display heading.

**The Sentence Case Rule.** Buttons, headings and names are written in sentence case or the case the user typed. Condensed weight carries the athletic voice; capitals do not.

## Layout

A single reading column, max 768px (max-w-3xl), 16px side gutters, 32px top and bottom padding inside `main`. The body is ruled every 28px; sheets cover the ruling and draw their own rules inside. Vertical rhythm between blocks steps in 8 / 12 / 16 / 24px; landing sections breathe at 96px (128px from sm).

Every logging control is 48px tall: set inputs, set save button, stacked primary actions, day tiles, the search frame. Touch targets are 44px minimum below md and shrink to their natural size once a pointer is present. Screen actions sit in a row at the end of what they close; an edit pins that row to the bottom edge on a translucent paper plate with a top rule. When installed as a PWA, a floating bottom bar (inset 20px, 64px tall) replaces the top nav links on phones.

## Elevation & Depth

Depth is a sheet lying on a page, not a glow: two-layer shadows, a 1px contact line plus a soft offset fall, cool-tinted in light and near-black in dark. Shadows are structural (a sheet exists) and respond to state (a pressable sheet lifts). There is no colored or blurred glow anywhere.

### Shadow Vocabulary
- **Sheet** (`0 1px 0 rgb(15 23 32 / 0.04), 0 6px 18px -12px rgb(15 23 32 / 0.28)`): every card, the ledger, the primary ink block at rest.
- **Lift** (`0 2px 0 rgb(15 23 32 / 0.04), 0 14px 28px -16px rgb(15 23 32 / 0.38)`): a card or primary button under hover, and the floating bottom bar.

### Named Rules
**The Lift Rule.** One hover language for the whole app: a pressable sheet rises 2px over 180ms (cubic-bezier(0.22, 1, 0.36, 1)) and its shadow lengthens; on press it sinks 1px and scales to 0.99. Hover never carries meaning alone.

## Shapes

Corners are a sheet's, never pillowy: 8px on sheets (cards, ledgers, set rows), 6px on controls (buttons, fields, menu rows, icon buttons), 2 to 4px on small marks (rail steps, progress steps, search submit tile). Full rounding is reserved for status badges and avatars; the floating bottom bar is the one 12px shape. Borders are 1px hairlines in rule colour; a title field is a single 2px underline with no box. Empty slots (add a set, add a day) are dashed.

## Components

### Buttons
Tactile blocks with one hierarchy: ink for go, outline for the rest.
- **Shape:** gently squared (6px).
- **Primary:** ink block with paper text, 12px 20px, sheet shadow at rest, lift shadow and 88% ink on hover. Full-width 48px when stacked at the top of a routine or workout page.
- **Stop / Done-editing:** the same ink, unfilled: 1px ink border on a sheet, ink text, sheet-tint on hover.
- **Ghost:** sheet with a 1px rule border and ink text; hover darkens the border to ink, never to blue.
- **Danger:** red-pen fill, ghost geometry, so a confirm pair ends on one line and one height.
- **Done readout:** primary geometry in banked green, not pressable.
- **Dashed add:** dashed pencil border, pencil text; hover goes ink on sheet.
- **Disabled:** 40% opacity, no shadow, no pointer events.

### Chips / Badges
- **Style:** pill, widened uppercase label, 6px 10px.
- **State:** active is a highlighter fill with ink text; finished is a banked-ink outline and text; pending is a rule outline in pencil; incomplete is the same, dashed.

### Cards / Containers
- **Corner Style:** 8px.
- **Background:** white sheet (sheet-dark in dark).
- **Shadow Strategy:** sheet at rest; linked cards lift and take the lift shadow, border darkens to pencil.
- **Border:** 1px rule. State is never a coloured edge.
- **Internal Padding:** 16px.

### Inputs / Fields
- **Style:** 1px rule border on sheet-tint, 6px, 10px 12px, medium weight; pencil border on hover.
- **Focus:** border turns ballpoint, fill turns white sheet, and a 3px ballpoint halo at 22%.
- **Error:** the border is swapped to red pen, not added.
- **Number boxes:** figure type, centred, 48px; a number that reads itself back (seconds as minutes, 0 kg as bodyweight) lifts and a small pencil note rises in underneath it.
- **Title field:** no box, a 2px pencil underline that darkens to ink on hover and goes ballpoint on focus.
- **Search:** one 48px framed bar; the input inside has no box and the frame carries focus. Submit is a small ink tile at its end, turning banked green once found.

### Navigation
- **Top bar:** sticky, paper at 90% with backdrop blur and a bottom rule. Wordmark left; links in button type, 14px icons. Active link is a highlighter fill with ink text; inactive is pencil, sheet-tint on hover.
- **Bottom bar (installed, mobile):** a floating sheet at 92% with lift shadow and 12px corners. A single highlighter tile slides under the active tab (300ms, cubic-bezier(0.22, 1, 0.36, 1)); the bar tucks away on scroll.

### Set Row (signature)
The heart of the logbook. Each set is a 48px row: set number in figure type, weight and reps boxes, a 48px save block. The live set gets a wide, thin highlighter stroke (42% highlighter in light, 20% in dark) drawn left to right over 560ms, and its number sits on a solid highlighter square. When the set is saved the row loses the stroke, the save block turns to a sheet-tint tile with a banked-ink check, and the next row draws its own: the highlighter moving down the page. Last time is written in pencil under each figure; the signed delta in banked-ink (up) or red pen (down).

**Effort stamp.** How a set felt (Fallo / Dura / Sobraba; "Justa" is never stamped) sits on the top-right corner of the reps box, half over its edge: condensed caps at 11px in a 1px ruled frame of the answer's colour (red pen, draft-ink, banked-ink) on a white sheet, set square, with the glyph alone on phones and the word beside it from md up. Banked in front of the lifter it lands once (260ms, from slightly above and too big, settling flat); loaded with the page it is simply there. Last session's answer over an empty box is the same stamp dashed at half strength.

### Week Rail and Progress Ladder (signature)
A row of short steps, one per week or per set: past steps in ink, the current step taller under the highlighter with a 1px ink ring, future steps in rule or sheet-tint. Past 24 steps it collapses to a single ink bar on sheet-tint.

### Ruled Ledger (signature)
History summaries as one sheet divided by 1px rules: a label and pencil caption on the left, a large figure on the right, rows 12px 16px. An effort strip below is a 12px segmented bar with a legend of small square swatches.

### Wordmark (provisional)
"Krafitt" in display type with a small highlighter square ringed in ink as its full stop. A placeholder until the new logo is designed; do not derive further identity from it.

## Do's and Don'ts

### Do:
- **Do** lay highlighter yellow behind ink with on-highlighter text: today, the live set, the current week, the active tab, a record.
- **Do** make ink the only solid primary block, 6px corners, sheet shadow, lifting 2px on hover.
- **Do** write every weight, rep and delta in the figure cut with tabular numerals.
- **Do** draw structure with 1px rule hairlines and keep the 28px ruling visible on the page between sheets.
- **Do** say a sheet's state with what is on it: a highlighter mark, a badge, a word.
- **Do** keep skipped and missed sets on the page as stamped states rather than removing them.
- **Do** keep every logging control 48px tall and every touch target at least 44px on phones.

### Don't:
- **Don't** set yellow as text or as a hairline; it is unreadable on paper and an invisible focus ring.
- **Don't** put more than one live highlighter moment on a screen.
- **Don't** use green as a large fill or red as anything other than down, missed, wrong or destructive.
- **Don't** mark state with coloured side-tab borders on cards or rows.
- **Don't** use glows, neon, or coloured blurred shadows; depth is the sheet's offset shadow only.
- **Don't** uppercase buttons or headings; capitals belong only to the small column-head label, and never as a kicker above a heading.
- **Don't** round sheets past 8px or controls past 6px; pills are for badges and avatars only.
