// Shared class strings, so every form and button in the app looks the same.
// Hover always pairs with an :active state (.lift in globals.css): a touch
// screen has no hover, so it can never be the only feedback.
//
// The world is a training logbook: white sheets lying on ruled paper, 1px
// rules, ink for what you press, the highlighter for where you are. Corners
// are a sheet's — 6px, never pillowy — and depth is the sheet's shadow, not a
// glow.

// Width lives outside the field styling: a row that sizes its own columns
// cannot win against a w-full baked into the shared string.
//
// text-sm below md is only safe because layout.tsx pins maximumScale to 1 —
// iOS Safari auto-zooms into any focused field under 16px otherwise.
const fieldBase =
    'rounded-md border bg-surface2 px-3 py-2.5 text-sm md:text-base font-medium text-ink ' +
    'transition-[border-color,background-color,box-shadow] duration-150 ' +
    'placeholder:text-muted placeholder:font-normal ' +
    'focus:border-accent focus:bg-surface focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_22%,transparent)] ' +
    'focus:outline-none disabled:pointer-events-none disabled:opacity-35';

export const fieldClass = `${fieldBase} border-line hover:border-muted`;

/** The same field, flagged as wrong. The border colour is swapped, not added:
    two border-colour utilities on one element and the winner comes down to the
    order Tailwind emits them, which is not the order they are written in. */
export const wrongFieldClass = `${fieldBase} border-danger hover:border-danger`;

export const inputClass = `w-full min-w-0 ${fieldClass}`;

/**
 * A search drawn as one frame rather than a field with a button beside it:
 * the input inside has no box of its own (`ruled` stands its focus ring down)
 * and the frame going accent is the focus indicator for the whole bar. 48px,
 * the height of the day tiles and the set rows. The ink tile at its end is
 * the submit.
 */
const searchFrameBase =
    'flex h-12 items-stretch rounded-md border bg-surface transition-[border-color,box-shadow] duration-150';

export const searchFrameClass =
    `${searchFrameBase} border-line hover:border-muted ` +
    'focus-within:border-accent focus-within:hover:border-accent ' +
    'focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_22%,transparent)]';

/** The same frame once the search has found who it was looking for. Swapped,
    not added, for the same reason as `wrongFieldClass`. */
export const foundSearchFrameClass = `${searchFrameBase} border-done-ink`;

export const searchInputClass =
    'ruled min-w-0 flex-1 bg-transparent pl-3.5 pr-1 text-sm md:text-base font-medium ' +
    'text-ink placeholder:text-muted placeholder:font-normal focus:outline-none ' +
    '[&::-webkit-search-cancel-button]:appearance-none';

/** The square at the end of the frame: the ink block every "go" is. */
const searchTileBase =
    'm-1 grid w-10 shrink-0 place-items-center rounded-[4px] transition-colors';

export const searchSubmitClass =
    `${searchTileBase} bg-ink text-bg hover:bg-ink/85 ` +
    'active:translate-y-px disabled:pointer-events-none disabled:opacity-40';

/** What stands in the submit's place once someone is found. */
export const searchFoundClass = `${searchTileBase} bg-done text-on-done`;

/** One height for every control on a set row of the editor — select, number
    box, technique field, the readout that stands in for the numbers — so the
    columns line up down the card whatever each row is asking for. */
export const rowFieldClass = 'h-12';

/** How a number box on such a row looks. How it takes its width is left to the
    caller: the reps share out their slot, the drop or rest-pause value takes
    its column. */
export const numberClass = (wrong: boolean) =>
    `${wrong ? wrongFieldClass : fieldClass} ${rowFieldClass} min-w-0 ` +
    `px-1 text-center md:px-3`;

/** The column a drop or rest-pause set puts its own amount in. Narrow on a
    phone — it holds two digits and a unit, and every pixel it does not need is
    a pixel the reps beside it do — and back to field width from md up. */
export const valueSlotClass = 'w-14 shrink-0 md:w-32';
export const wrongInputClass = `w-full min-w-0 ${wrongFieldClass}`;

/** The one field that titles the card it sits in, rather than collecting a
    value inside it: no box and no fill, just the line you write on. `ruled`
    (globals.css) stands the shared focus ring down — a ring would draw the
    rectangle this field exists to not have — and the line going accent is the
    focus indicator in its place. */
const titleBase =
    'ruled w-full min-w-0 border-b-2 bg-transparent px-0 py-1.5 text-ink ' +
    'transition-colors placeholder:text-muted placeholder:font-normal ' +
    'focus:border-accent focus:outline-none disabled:opacity-30';

/** Rests a step darker than a boxed field does: `line` is an edge between two
    surfaces, and with no box around it this rule has to read on its own as a
    line you write on. */
export const titleInputClass = `${titleBase} border-muted hover:border-ink`;
export const wrongTitleInputClass = `${titleBase} border-danger hover:border-danger`;

/** Every button's type: Archivo at its normal width, semibold, in the case the
    label is written in. No capitals — a button is an instruction, not a shout. */
const buttonType =
    'font-display text-[0.9375rem] font-semibold tracking-[-0.005em]';

/** The one button that means "go": a block of ink. In the dark theme the ink
    is white gel and the block turns with it, so it is always the heaviest
    thing on the screen. */
export const primaryClass =
    `lift charged rounded-md bg-ink px-5 py-3 ${buttonType} text-bg ` +
    'hover:bg-ink/88 disabled:pointer-events-none disabled:opacity-40';

/** What stands in for the "go" button once there is nothing left to do: its
    shape, in done green, and nothing to press. */
export const doneClass = `rounded-md bg-done px-5 py-3 ${buttonType} text-on-done`;

/** The filled button for a move nothing brings back. Same geometry as the ghost
    it stands next to, so a pair of them ends on one line and one height —
    danger is the only difference, and the only place the app fills with it. */
export const dangerClass =
    `lift rounded-md bg-danger px-4 py-2.5 ${buttonType} text-on-danger ` +
    'hover:bg-danger/88 disabled:pointer-events-none disabled:opacity-40';

/** The row a screen's one main move sits in, at the end of what it closes. */
export const barClass = 'mt-4 flex items-stretch gap-2';

/** The same row pinned to the bottom edge, for a screen whose move has to stay
    in reach however far the page is scrolled — an edit, which is not finished
    until it is saved. Pinned it does need the rule and the plate: the page
    runs under it. Installed, it clears the home indicator itself. */
export const stickyBarClass =
    'sticky -bottom-px z-10 -mx-4 mt-4 flex items-stretch gap-2 border-t border-line ' +
    'bg-bg/90 px-4 py-3 backdrop-blur-md ' +
    'standalone:pb-[max(0.75rem,env(safe-area-inset-bottom))]';

/** The second button: a sheet with a rule round it, ink type. Hover darkens
    the rule to ink, so it answers without borrowing the accent's meaning. */
export const ghostClass =
    `lift rounded-md border border-line bg-surface px-4 py-2.5 ${buttonType} text-ink ` +
    'hover:border-ink disabled:pointer-events-none disabled:opacity-40';

/** The stacked pair at the top of a routine's or a workout's page: the one
    move the screen is for, and above it the way back to what has been logged.
    Full width, and one height for both — pinned rather than left to each one's
    padding, since the ghost carries a border the fills do not.

    Starting is the ink block. Ending or pausing the time under way is not the
    same press and must not read as one: it is the ink outline — the same ink,
    no fill — so it is plainly the quieter of the two. */
const stackedAction = 'flex h-12 w-full items-center justify-center gap-2';

export const startActionClass = `${primaryClass} ${stackedAction}`;

export const stopActionClass =
    `lift rounded-md border border-ink bg-surface px-5 ${buttonType} text-ink ` +
    `hover:bg-surface2 disabled:pointer-events-none ${stackedAction}`;

/** The third face of that button, for a routine that has run its course:
    `doneClass` at the stacked size. A readout, not a control — so it is never
    a button, and says what the state is rather than offering a move. */
export const finishedActionClass = `${doneClass} ${stackedAction}`;

export const secondaryActionClass = `${ghostClass} ${stackedAction}`;

/** Two secondary actions sharing one line of a wrapping row: each grows from
    nothing to its half, and never shrinks under it, so two sit side by side,
    one alone takes the line, and the full-width "go" under them keeps its
    own. */
export const pairClass = 'flex-1 basis-0 min-w-[calc(50%-0.25rem)]';

/** The same secondary button once it is the one that closes an edit: ruled
    in ink instead of the hairline, so it reads as the way out. Written out
    rather than layered over `ghostClass`, whose border colour it would
    otherwise be fighting for Tailwind's output order. */
export const doneActionClass =
    `lift rounded-md border border-ink bg-surface px-4 ${buttonType} text-ink ` +
    `hover:bg-surface2 disabled:pointer-events-none ${stackedAction}`;

/** A sheet lying on the ruled page. State is never a coloured edge: it is said
    by what is on the sheet — a highlighter mark, a badge, a word. */
export const cardClass =
    'rounded-lg border border-line bg-surface p-4 shadow-sheet';

/** Interactive card: same sheet, lifting off the page on hover. */
export const cardLinkClass = `${cardClass} lift hover:border-muted hover:shadow-lift`;

export const labelClass = 'eyebrow text-muted';

/** The × that drops a row, exercise or set alike. One size for both, so the
    fields they sit next to end on the same edge instead of a few pixels apart.
    A finger-sized box on a phone; from md up a mouse can have the tight one.

    Same hover as `iconButtonClass` below, whose column it shares: the box
    fills, so a mark that is nothing but a glyph still has an edge to be
    pointed at. The colour it goes is the one difference — red pen, because
    this is the mark that takes something away without asking first. */
export const removeButtonClass =
    'flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md ' +
    'text-muted transition-colors hover:bg-surface2 hover:text-danger ' +
    'disabled:pointer-events-none disabled:opacity-30 ' +
    'md:min-h-0 md:min-w-0 md:p-2';

/** Small icon button, for secondary row actions. Same story: 44px of target on
    a phone, back to its own size once there is a pointer. */
export const iconButtonClass =
    'flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-md ' +
    'p-2 text-muted transition-colors hover:bg-surface2 hover:text-ink ' +
    'md:min-h-0 md:min-w-0';

/** A row inside a Dropdown panel — link or button alike. */
export const menuItemClass =
    'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-ink ' +
    'transition-colors hover:bg-surface2';

/** The delete row of a menu, in red pen. */
export const menuDangerClass =
    'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-danger ' +
    'transition-colors hover:bg-danger/10';

/** Stands in for something not there yet: another set, another exercise, another
    day. Dashed, like the empty row at the bottom of a log page, so an empty
    slot never reads as a control with the same weight as the data around it.
    Size comes from the caller. */
export const dashedActionClass =
    'lift flex items-center justify-center gap-2 rounded-md border border-dashed ' +
    `border-muted/60 ${buttonType} text-muted ` +
    'transition-colors hover:border-ink hover:bg-surface hover:text-ink ' +
    'disabled:pointer-events-none disabled:opacity-40';

/** Pill, for a count or a status. */
export const badgeClass =
    'eyebrow inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5';

/** Skeleton heights (components/ui/skeleton.tsx) that loading files set too.
    Here rather than there: that module is a client one, and a server file
    importing a string from it gets a client reference, not the string. */
export const eyebrowLine = 'h-[13.2px] md:h-[14.4px]';

/** A `badgeClass` pill with its 1px border. */
export const badgeLine = 'h-[27.2px] md:h-[28.4px]';
