// Shared class strings, so every form and button in the app looks the same.
// Hover always pairs with an :active state (.lift in globals.css): a touch
// screen has no hover, so it can never be the only feedback.
//
// Geometry is deliberately tight — 6-8px radii, 2px rules — because soft
// rounded cards read as "wellness" and this is a barbell app.

// Width lives outside the field styling: a row that sizes its own columns
// cannot win against a w-full baked into the shared string.
//
// text-sm below md is only safe because layout.tsx pins maximumScale to 1 —
// iOS Safari auto-zooms into any focused field under 16px otherwise.
const fieldBase =
    'rounded-md border-2 bg-surface2 px-3 py-2.5 text-sm md:text-base font-medium text-ink ' +
    'transition-colors placeholder:text-muted placeholder:font-normal ' +
    'focus:border-pulse focus:outline-none disabled:pointer-events-none disabled:opacity-30';

export const fieldClass = `${fieldBase} border-line hover:border-muted`;

/** The same field, flagged as wrong. The border colour is swapped, not added:
    two border-colour utilities on one element and the winner comes down to the
    order Tailwind emits them, which is not the order they are written in. */
export const wrongFieldClass = `${fieldBase} border-danger hover:border-danger`;

export const inputClass = `w-full min-w-0 ${fieldClass}`;

/**
 * A search drawn as one frame rather than a field with a button beside it:
 * the input inside has no box of its own (`ruled` stands its focus ring down)
 * and the frame going pulse is the focus indicator for the whole bar. 48px,
 * the height of the day tiles and the set rows. The volt tile at its end is
 * the submit.
 */
const searchFrameBase =
    'flex h-12 items-stretch rounded-md border-2 bg-surface2 transition-colors';

export const searchFrameClass =
    `${searchFrameBase} border-line hover:border-muted ` +
    'focus-within:border-pulse focus-within:hover:border-pulse';

/** The same frame once the search has found who it was looking for. Swapped,
    not added, for the same reason as `wrongFieldClass`. */
export const foundSearchFrameClass = `${searchFrameBase} border-surge-ink`;

export const searchInputClass =
    'ruled min-w-0 flex-1 bg-transparent pl-3.5 pr-1 text-sm md:text-base font-medium ' +
    'text-ink placeholder:text-muted placeholder:font-normal focus:outline-none ' +
    '[&::-webkit-search-cancel-button]:appearance-none';

/** The square at the end of the frame. Volt as a fill, as everywhere. */
const searchTileBase =
    'm-1 grid w-10 shrink-0 place-items-center rounded-sm transition-colors';

export const searchSubmitClass =
    `charged ${searchTileBase} bg-volt text-on-volt hover:bg-volt2 ` +
    'active:translate-y-px disabled:pointer-events-none disabled:opacity-40';

/** What stands in the submit's place once someone is found. */
export const searchFoundClass = `${searchTileBase} bg-surge text-on-surge`;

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
    value inside it: no box and no fill, just a rule underneath. `ruled`
    (globals.css) stands the shared focus ring down — a ring would draw the
    rectangle this field exists to not have — and the rule going pulse is the
    focus indicator in its place. */
const titleBase =
    'ruled w-full min-w-0 border-b-2 bg-transparent px-0 py-1.5 text-ink ' +
    'transition-colors placeholder:text-muted placeholder:font-normal ' +
    'focus:border-pulse focus:outline-none disabled:opacity-30';

/** Rests a step darker than a boxed field does: `line` is an edge between two
    surfaces, and with no box around it this rule has to read on its own as a
    line you write on. */
export const titleInputClass = `${titleBase} border-muted hover:border-ink`;
export const wrongTitleInputClass = `${titleBase} border-danger hover:border-danger`;

/** The one button that means "go". Volt only ever appears as a fill. */
export const primaryClass =
    'lift charged rounded-md bg-volt px-5 py-3 font-display text-lg font-extrabold uppercase ' +
    'tracking-wide text-on-volt hover:bg-volt2 disabled:pointer-events-none ' +
    'disabled:opacity-40';

/** What stands in for the "go" button once there is nothing left to do: its
    shape, in surge, the colour of a set logged, and nothing to press. */
export const doneClass =
    'rounded-md bg-surge px-5 py-3 font-display text-lg font-extrabold uppercase ' +
    'tracking-wide text-on-surge';

/** The filled button for a move nothing brings back. Same geometry as the ghost
    it stands next to, so a pair of them ends on one line and one height —
    danger is the only difference, and the only place the app fills with it. */
export const dangerClass =
    'lift rounded-md bg-danger px-4 py-2.5 font-display text-sm font-bold uppercase ' +
    'tracking-wide text-on-danger hover:bg-danger/85 disabled:pointer-events-none ' +
    'disabled:opacity-40';

/** The row a screen's one main move sits in, at the end of what it closes.
    Nothing but the row: resting in the page it needs no rule to be told from
    what is above it, and no plate of its own — the page is already behind
    it. */
export const barClass = 'mt-4 flex items-stretch gap-2';

/** The same row pinned to the bottom edge, for a screen whose move has to stay
    in reach however far the page is scrolled — an edit, which is not finished
    until it is saved. Pinned it does need the rule and the plate: the page
    runs under it. Installed, it clears the home indicator itself. */
export const stickyBarClass =
    'sticky -bottom-px z-10 -mx-4 mt-4 flex items-stretch gap-2 border-t border-line ' +
    'bg-bg/85 px-4 py-3 backdrop-blur-md ' +
    'standalone:pb-[max(0.75rem,env(safe-area-inset-bottom))]';

export const ghostClass =
    'lift rounded-md border-2 border-line px-4 py-2.5 font-display text-sm font-bold uppercase ' +
    'tracking-wide text-muted hover:border-pulse hover:text-pulse ' +
    'disabled:pointer-events-none disabled:opacity-40';

/** The stacked pair at the top of a routine's or a workout's page: the one
    move the screen is for, and above it the way back to what has been logged.
    Full width, and one height for both — pinned rather than left to each one's
    padding, since the ghost carries a 2px border the fills do not.

    Starting is volt, the "go" fill, with the `charged` glow that comes with
    it. Ending or pausing the time under way is not the same press and must not
    read as one: it takes draft, the app's one "not finished with this yet"
    colour, as a fill under `--on-draft` — the only way the palette lets
    yellow be anything but a rule — and no glow, that shadow being volt's. */
const stackedAction = 'flex h-11 w-full items-center justify-center gap-2';

/** The `!` on the text size: two text- utilities on one element come down to
    the order Tailwind emits them in, not the order they are written. */
export const startActionClass = `${primaryClass} ${stackedAction} text-sm!`;

export const stopActionClass =
    'lift rounded-md bg-draft px-5 font-display text-sm font-extrabold ' +
    'tracking-wide uppercase text-on-draft hover:bg-draft/85 ' +
    `disabled:pointer-events-none ${stackedAction}`;

/** The third face of that button, for a routine that has run its course:
    `doneClass`, the surge plate that stands in for "go" when there is nothing
    left to press, at the stacked size. A readout, not a control — so it is
    never a button, and says what the state is rather than offering a move. */
export const finishedActionClass = `${doneClass} ${stackedAction} text-sm!`;

export const secondaryActionClass = `${ghostClass} ${stackedAction}`;

/** The same secondary button once it is the one that closes an edit: surge,
    the green everything in the app finishes on, as a rule and a label — the
    `finished` badge's own pair. Written out rather than layered over
    `ghostClass`, whose border and text colours it would otherwise be fighting
    for Tailwind's output order. Not `doneClass`, which is the surge plate that
    stands in for a button with nothing left to press. */
export const doneActionClass =
    'lift rounded-md border-2 border-surge px-4 font-display text-sm font-bold ' +
    'tracking-wide uppercase text-surge hover:border-surge/70 ' +
    `hover:text-surge/70 disabled:pointer-events-none ${stackedAction}`;

/** Every panel wears the same thick left rule: it is the app's one ornament,
    and a card that swaps its colour reads as active/done before any text does. */
export const cardClass =
    'rounded-md border border-line border-l-[3px] bg-surface p-4';

/** Interactive card: same shell, plus the app's hover language. */
export const cardLinkClass = `${cardClass} lift hover:border-pulse`;

export const labelClass = 'eyebrow text-muted';

/** The × that drops a row, exercise or set alike. One size for both, so the
    fields they sit next to end on the same edge instead of a few pixels apart.
    A finger-sized box on a phone; from md up a mouse can have the tight one.

    Same hover as `iconButtonClass` below, whose column it shares: the box
    fills, so a mark that is nothing but a glyph still has an edge to be
    pointed at. The colour it goes is the one difference, and a deliberate
    one — the menu's hover is pulse, this one danger, because this is the mark
    that takes something away without asking first. */
export const removeButtonClass =
    'flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md ' +
    'text-muted transition-colors hover:bg-surface2 hover:text-danger ' +
    'disabled:pointer-events-none disabled:opacity-30 ' +
    'md:min-h-0 md:min-w-0 md:p-2';

/** Small text button, for destructive or secondary row actions. Same story:
    44px of target on a phone, back to its own size once there is a pointer. */
export const iconButtonClass =
    'flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-md ' +
    'p-2 text-muted transition-colors hover:bg-surface2 hover:text-pulse ' +
    'md:min-h-0 md:min-w-0';

/** A row inside a Dropdown panel — link or button alike. */
export const menuItemClass =
    'flex items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold text-muted ' +
    'transition-colors hover:bg-surface2 hover:text-pulse';

/** The delete row of a menu. Its own colour rather than the menu's:
    `menuItemClass` ends in a pulse hover, and two hover:text- utilities on one
    element come down to the order Tailwind emits them in. */
export const menuDangerClass =
    'flex items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold text-danger ' +
    'transition-colors hover:bg-surface2 hover:text-danger/70';

/** Stands in for something not there yet: another set, another exercise, another
    day. Dashed rather than filled, so an empty slot never reads as a control
    with the same weight as the data around it. Size comes from the caller. */
export const dashedActionClass =
    'lift flex items-center justify-center gap-2 rounded-md border-2 border-dashed ' +
    'border-line font-display text-sm font-bold tracking-wide uppercase text-muted ' +
    'transition-colors hover:border-pulse hover:text-pulse ' +
    'disabled:pointer-events-none disabled:opacity-40';

/** Uppercase pill, for a count or a status. */
export const badgeClass =
    'eyebrow inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5';

/** Skeleton heights (components/ui/skeleton.tsx) that loading files set too.
    Here rather than there: that module is a client one, and a server file
    importing a string from it gets a client reference, not the string. */
export const eyebrowLine = 'h-[13.2px] md:h-[15.6px]';

/** A `badgeClass` pill with its 2px border. */
export const badgeLine = 'h-[29.2px] md:h-[31.6px]';
