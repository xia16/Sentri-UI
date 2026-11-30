/**
 * Sentri's shared component layer. Every function returns an HTML string;
 * the caller owns state, business rules and navigation, and wires clicks by
 * delegating on `data-action` / `data-value`. All text arguments are escaped;
 * arguments named `icon`, `action` (heading), `trailing`, `control`, `lead`
 * and `valueHtml` are raw HTML the caller must trust.
 */

/** An icon's SVG markup, e.g. `SentriIcons.icon('chevron')`. */
type IconHtml = string;
/** Only `data-*` and `aria-*` keys are kept; everything else is dropped. */
type SafeAttrs = Record<string, string | number | boolean>;
/** Registry ids for a component's text slots. The slot is wrapped in `<span data-str="id">`
 *  and filled by the screen shell; without an id the output is unchanged. */
type Strs<K extends string> = { [P in K]?: string };
/** Arguments for the string at each slot, written as `data-args` JSON. */
type StrArgs<K extends string> = { [P in K]?: Record<string, unknown> };

export interface HeadingAction { label: string; action: string; value?: string; ariaLabel?: string; disabled?: boolean; strs?: Strs<'label'>; args?: StrArgs<'label'> }

export interface HeadingProps {
  title: string;
  /** Leading 16px icon. */
  icon?: IconHtml;
  /** One muted line under the title. */
  description?: string;
  /** Section only. Short right-aligned muted text, e.g. "Mon 09:42". */
  meta?: string;
  /** Section only. One right-aligned text action: the standard link with its › (a 48px target), or raw HTML for a button or link. */
  action?: HeadingAction | string;
  /** page (a screen or sheet title) · section (default; a block's title above its panel) · group (a run of rows or log
   *  entries, muted). "panel" is retired and reads as section. A kind drops the slots it does not carry. */
  kind?: 'page' | 'section' | 'group' | 'panel';
  /** h1–h6; default 4. */
  level?: number;
  className?: string;
  strs?: Strs<'title' | 'description' | 'meta'>;
  args?: StrArgs<'title' | 'description' | 'meta'>;
}

export interface PanelOptions {
  className?: string;
  tag?: 'div' | 'section' | 'article' | 'aside' | 'dl';
}

export interface Fact {
  label: string;
  /** Empty or null renders an em dash. */
  value?: string | number | null;
  /** Trusted markup in place of value. Never a button or link: facts do not act. */
  valueHtml?: string;
  /** Set the value as an ID: mono, never broken across lines. */
  mono?: boolean;
  /** A small muted line under the value. */
  meta?: string;
  strs?: Strs<'label' | 'value' | 'meta'>;
  args?: StrArgs<'label' | 'value' | 'meta'>;
}

export interface RowProps {
  variant?: RowCopyProps["variant"];
  reason?: string;
  /** A string, or (candidate, ADR 0002) a token list with colour on the value: `[[{text:'Overdue'},{text:'3 days',tone:'red'}]]`. */
  /** With `variant: 'animal'` and no `right`: the figure on the right (the old headline). Otherwise required. */
  title?: string | Token[];
  /** A string, or (candidate) a token list the row draws with `·` between tokens — the row law's line 2. With `variant: 'animal'`: the 13px context line under the ID. */
  description?: string | Token[];
  /** 18px icon in a 34px tinted tile. */
  icon?: IconHtml;
  /** When set the row is a <button data-action> with a chevron; otherwise a static <div>. */
  action?: string;
  value?: string;
  disabled?: boolean;
  /** Before the rail: a typed word ({ text, tone }). Legacy plain strings are escaped text. Not with chip. */
  trailing?: string | Exclude<Part, string>;
  /** Candidate: the right end. auto (default): a chevron when action is set · chevron · edit (✎, a done row whose tap opens Edit) · none. */
  trail?: 'auto' | 'chevron' | 'edit' | 'none';
  attrs?: SafeAttrs;
  className?: string;
  /** Candidate: a leading mono identifier (crate `A02`) at `identifier-strong`, in a `row-code-min` column. Not with icon. */
  code?: string;
  /** Candidate: line 2 set in mono (the row law). Not drawn by the animal variant. */
  mono?: boolean;
  /** `variant: 'animal'`: the right side, a state (figure over word) or one line of compact condition tags (call `rowFitTags(root)` after render). Without it, `title` is the figure and `chip` the word. */
  right?: AnimalRight;
  /** `variant: 'animal'`: a fixed left column such as '112px' (the context ends in an ellipsis). Default: the left takes what the right leaves. */
  contextWidth?: string;
  /** Candidate: the row's one status chip (a Status word). Not with trailing. */
  chip?: StatusProps;
  /** Candidate: title and description wrap instead of truncating (evidence lines, long mono tokens). */
  wrap?: boolean;
  /** Token parts join without spaces (zh strings that carry none). */
  tight?: boolean;
  id?: string;
  strs?: Strs<'title' | 'description' | 'trailing' | 'code'>;
  args?: StrArgs<'title' | 'description' | 'trailing' | 'code'>;
}

export interface LogEntry {
  title: string;
  detail?: string;
  /** The stamp as text: "07:14 · G.H". Or pass at and by and the component writes it. */
  meta?: string;
  /** When it was recorded: a Date, epoch ms, or 'YYYY-MM-DD' / 'YYYY-MM-DDTHH:MM'. */
  at?: Date | number | string;
  /** Initials of who recorded it. */
  by?: string;
  /** Categorised variant: the kind of event, one word above the title. */
  category?: string;
  /** This entry corrects an earlier one: a "Corrected" word above the title. */
  corrected?: boolean;
  /** The original value, as a muted line (implies corrected). */
  was?: string;
  extraHtml?: string;
  strs?: Strs<'category' | 'title' | 'detail' | 'meta'>;
  args?: StrArgs<'category' | 'title' | 'detail' | 'meta'>;
}
/** description (candidate, ADR 0002): one muted line under the group label. */
export interface LogDayOptions { now?: Date | number | string; lang?: string; today?: string; yesterday?: string }
export interface LogGroup { label?: string; description?: string; entries: LogEntry[]; strs?: Strs<'label' | 'description'>; args?: StrArgs<'label' | 'description'> }


export interface PickerItem { group?: string; disabled?: boolean; reason?: string; strs?: Strs<'label' | 'meta'>; args?: StrArgs<'label' | 'meta'>; value: string; label: string; meta?: string; aliases?: string[]; secondaryAction?: {label: string; action: string}; children?: PickerItem[]; attrs?: SafeAttrs }
export interface PickerBodyProps { variant?: 'single' | 'multi' | 'cascade' | 'cascade-multi'; items?: PickerItem[]; selected?: string[]; path?: string[]; query?: string; action?: string; stepAction?: string; searchAttrs?: SafeAttrs; loading?: boolean; error?: string; strs?: Strs<'search' | 'all' | 'loading' | 'error' | 'empty' | 'noMatch'>; args?: StrArgs<'search' | 'all' | 'loading' | 'error' | 'empty' | 'noMatch'> }
export interface PickerFieldProps {
  /** Optional contextual name for repeated fields; current display is appended to it. Visible label remains. */
  ariaLabel?: string;
  /** Marks a required field (data-required); the host gives it error "Required" when its waiting commit is tapped while empty. */
  required?: boolean;
  /** The muted "Optional" word beside the label: true draws the registry word (ds.field.optional); a string is the word in the page's language. */
  optional?: boolean | string;
  variant?: 'single' | 'multi' | 'cascade' | 'cascade-multi';
  selected?: string[];
  /** Record forms: the chosen names, shown on the trigger instead of a count. */
  names?: string[];
  path?: string[];
  reason?: string;
  error?: string;
  loading?: boolean;
  pressed?: boolean;
  active?: boolean;
  /** Raw HTML label text (usually a plain string). */
  label?: string;
  value?: string;
  /** Text shown in place of value. */
  display?: string;
  /** Default "Select"; multi displays None or n selected. */
  placeholder?: string;
  /** Default "open-picker". */
  action?: string;
  /** Sent as data-picker-key so one handler can open the right sheet. */
  key?: string;
  disabled?: boolean;
  className?: string;
  /** display (or value) targets the shown value; placeholder targets the empty state. */
  strs?: Strs<'label' | 'display' | 'value' | 'placeholder'>;
  args?: StrArgs<'label' | 'display' | 'value' | 'placeholder'>;
}

/** [value, label, subtitle?, groupName?, ids?]; a group's ids come from its first option. */
export type PickerOption = [string, string, string?, string?, { disabled?: boolean; reason?: string; strs?: Strs<'label' | 'sub' | 'group'>; args?: StrArgs<'label' | 'sub' | 'group'> }?];

export interface ChoiceRowProps {
  disabled?: boolean;
  reason?: string;
  pressed?: boolean;
  label: string;
  meta?: string;
  /** navigate: chevron · single: check when selected · multi: checkbox · radio (candidate): a visible ring, role=radio. */
  mode?: 'navigate' | 'single' | 'multi' | 'radio';
  action?: string;
  value?: string;
  selected?: boolean;
  /** Candidate: the label is an identifier, set in mono (crate codes, ear tags). */
  mono?: boolean;
  /** radio only: the roving tab stop (0) or not (-1). */
  tabindex?: 0 | -1;
  attrs?: SafeAttrs;
  className?: string;
  strs?: Strs<'label' | 'meta'>;
  args?: StrArgs<'label' | 'meta'>;
}

export interface SegmentProps {
  variant?: 'lens' | 'two-line-lens' | 'view-switch' | 'facet' | 'scope';
  state?: string;
  disabled?: boolean;
  reason?: string;
  /** [value, label, ids?] — the label is raw HTML so a count can be marked up. */
  options: [string, string, { strs?: Strs<'label'>; args?: StrArgs<'label'>; count?: string | number; disabled?: boolean; ariaLabel?: string; /** scope only: the option that opens the drawer to pick a part */ door?: boolean }?][];
  active?: string;
  action?: string;
  ariaLabel?: string;
  className?: string;
}

export interface IconButtonProps {
  variant?: 'bordered' | 'plain';
  /** The sync badge (owner 2026-10-18): a number beside the glyph; the button widens to fit. */
  count?: number | string;
  /** 'attention': the glyph in red, when a person must act. */
  tone?: '' | 'attention';
  pressed?: boolean;
  selected?: boolean;
  reason?: string;
  describedby?: string;
  attrs?: SafeAttrs;
  action?: string;
  icon: IconHtml;
  /** Required: becomes aria-label. */
  label: string;
  value?: string;
  /** A count badge, e.g. the number of applied filters. */
  badge?: string | number;
  disabled?: boolean;
  className?: string;
  /** badge only; `label` is an aria-label and has no twin. */
  strs?: Strs<'badge'>;
  args?: StrArgs<'badge'>;
}

/** Candidate (ADR 0001). Event contract for all three field cards: every control is a
 *  `<button data-action data-value="<field key>">`; delegate with `closest('[data-action]')`.
 *  The root carries `data-field`. A floor-gray key is `aria-disabled` and still fires. */

/** A text action shown in a Stepper's hint line (the fourth register, ≥48px). */
export interface StepperPointer { label: string; action: string; value?: string; strs?: Strs<'label'>; args?: StrArgs<'label'> }

/** Candidate. `− n +`: keys are `<button data-action data-value=key data-step="-step|step">`.
 *  A key emits a requested delta; the host posts it (immediate host) or adds it to a draft (staged host). */
export interface StepperProps {
  label: string;
  /** One muted line under the label, e.g. "among 11 alive". */
  description?: string;
  /** Always prints; 0 prints in muted. */
  value: number;
  /** Floor; default 0. − at the floor wears the floor-gray. */
  min?: number;
  /** Ceiling; omit when + is free. Pass ceiling copy in `hint` whenever set. 4ch value cell when ≥ 1000. */
  max?: number;
  /** Default 1. No auto-repeat; a double tap is two steps. */
  step?: number;
  /** Sent as data-value and data-field. */
  key?: string;
  /** Default "step". */
  action?: string;
  /** Let the value open a numeric keypad dialog. The action receives the field key. */
  valueAction?: { action: string; label?: string };
  /** row: inline record (default) · count: primary screen count · well: foster/reconcile. hero is a compatibility alias for count. */
  variant?: 'row' | 'count' | 'well' | 'hero';
  disabled?: boolean; reason?: string; error?: string; loading?: boolean; pressed?: boolean; status?: string; hintHtml?: string;
  /** A corrected value in Edit, amber plus the word Corrected. `tone: 'changed'` is accepted as an alias. */
  changed?: boolean;
  /** The value carries an unsaved staged addition (dead drawer): green plus a status receipt (pass the actual delta in status). Wins over changed.
   *  `tone: 'draft'` is accepted as an alias. */
  draft?: boolean;
  tone?: 'changed' | 'draft';
  /** The hint line: ceiling copy, or the count receipt. */
  hint?: string;
  /** Text actions at the floor: `Found dead? Record dead` · `Wrong count? Edit`. */
  pointers?: StepperPointer[];
  /** Reserve once per sheet: true reserves 48px for pointer actions or one text line; default false. */
  reserveHint?: boolean;
  /** Id of the label element; generated when omitted. */
  id?: string;
  className?: string;
  /** value gets args {n} automatically; decrease/increase are the keys' aria-labels (data-str-attr),
   *  each key named by the row label + its own label. */
  strs?: Strs<'label' | 'description' | 'value' | 'hint' | 'status' | 'decrease' | 'increase'>;
  args?: StrArgs<'label' | 'description' | 'value' | 'hint' | 'status' | 'decrease' | 'increase'>;
}

/** Candidate. A measured value with its unit; the box is
 *  `<button data-action="open-numpad" data-value=key aria-expanded aria-controls>`. */
export interface MeasureProps {
  /** Candidate: 'system' draws the box as a native text field on the phone's decimal keyboard (no Numpad), for one optional value in a form. Default 'pad'. */
  input?: 'pad' | 'system';
  /** With input 'system': the host's own attributes for the field (e.g. data-field). */
  inputAttrs?: string;
  /** Candidate: 'row' draws the Measure as one row of a flat list in the Stepper row's right column (label left, box right). Default 'stack'. */
  layout?: 'stack' | 'row';
  label: string;
  /** A muted word beside the label, e.g. "Optional". */
  optional?: string;
  /** The typed string, verbatim ("16."); empty prints the placeholder. Missing is not zero. */
  value?: string;
  /** Always written, e.g. "kg" or "°". */
  unit: string;
  /** false sets the unit tight to the value (`40.6°`). Default true. */
  unitGap?: boolean;
  /** Default "—". */
  placeholder?: string;
  key?: string;
  /** Default "open-numpad". */
  action?: string;
  /** The docked Numpad is editing it: ink border and caret; the range is not checked. */
  active?: boolean;
  /** The pad's id, for aria-controls. */
  controls?: string;
  /** Soft range [min, max], checked only when not active: outside it the tone becomes warn. */
  range?: [number, number];
  /** warn: soft amber hint, records · refused: struck amber, not recorded; the host withholds the primary. */
  tone?: 'warn' | 'refused' | 'changed';
  /** Corrected in Edit: the value prints amber; stands beside warn or refused. */
  changed?: boolean;
  /** Status line: range words (`Usual 8.8–27.5 kg · this is 30.4`) or the refusal. */
  hint?: string;
  /** A muted line under the hint, e.g. `was 16.8 kg`. */
  note?: string;
  id?: string;
  className?: string;
  strs?: Strs<'label' | 'optional' | 'value' | 'unit' | 'placeholder' | 'hint' | 'note'>;
  args?: StrArgs<'label' | 'optional' | 'value' | 'unit' | 'placeholder' | 'hint' | 'note'>;
}

/** A running-list line; tone 'warn' keeps an amber mark (`000254 · 1.42 kg · also on B04`). */
export interface NumpadRecent { text: string; tone?: 'warn'; strs?: Strs<'text'>; args?: StrArgs<'text'> }
/** A text action in a status line, e.g. `Use 000258`. */
export interface FieldAction { label: string; action: string; value?: string; strs?: Strs<'label'>; args?: StrArgs<'label'> }
/** Candidate. 1–9 · [. or gap] 0 ⌫; keys are `<button data-action data-value=key data-key="0-9|.|back">`.
 *  No commit key: the surface's bar primary commits. Keys never move. */
export interface NumpadProps {
  /** Candidate (ADR 0002): a run without the running list; the host speaks the last record in the status line. */
  compact?: boolean;
  /** The readout's label ("Piglet 5 of 11 · ear tag"); omit for keys only, under a Measure. */
  label?: string;
  /** The typed string — always a string (tags keep leading zeros). */
  value?: string;
  unit?: string;
  placeholder?: string;
  /** value is the next tag in sequence: muted, recordable as-is. */
  suggested?: boolean;
  /** 0 (default): no decimal key, its slot stays empty. n: a "." key and n places. */
  decimals?: number;
  /** Total digits (6 for ear tags). */
  maxLength?: number;
  /** Whole digits of a decimal value before the point. */
  intLength?: number;
  /** Newest first; at most three shown; three lines reserved in a run. */
  recent?: NumpadRecent[] | null;
  /** The root id, for a Measure's aria-controls. */
  id?: string;
  key?: string;
  /** Default "numpad". */
  action?: string;
  /** warn: amber hint (duplicate tag, short tag, unusual weight); the value still records. */
  tone?: 'warn';
  /** The status line (role=status, always mounted, 44px, scrolls inside itself). */
  hint?: string;
  /** Text actions in the status line, e.g. the named `Use 000258` transition. */
  actions?: FieldAction[];
  className?: string;
  /** digit gets args {n} per key; back, pad and recent are aria-labels (data-str-attr). */
  strs?: Strs<'label' | 'value' | 'unit' | 'placeholder' | 'hint' | 'digit' | 'decimal' | 'back' | 'pad' | 'recent'>;
  args?: StrArgs<'label' | 'value' | 'unit' | 'placeholder' | 'hint' | 'decimal' | 'back' | 'pad' | 'recent'>;
}

/** The typed draft the host holds between keys. */
export interface NumpadState { value: string; suggested?: boolean; suggestion?: string }
export type NumpadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'back';
/** 'suggestion' is the named transition back to the suggested tag (never the last ⌫). */
export type NumpadInputKey = NumpadKey | 'suggestion';
export interface NumpadLimits { decimals?: number; maxLength?: number; intLength?: number }

/* ---- Design-system candidates 2 (candidate, ADR 0002) ---- */
export type Tone = 'amber' | 'progress' | 'green' | 'red' | 'muted';
/** A piece of a line. tone colours this part only (the value, at 600); mono sets it in IBM Plex Mono. */
export type Part = string | { text: string; tone?: Tone; mono?: boolean; strs?: Strs<'text'>; args?: StrArgs<'text'> };
/** A token: one part, or a word and its value as a list of parts. Tokens with sep 'dot' are joined by a real `·` text node. */
export type Token = Part | Part[];
/** The status kinds: one colour map (awaiting muted, active progress, done green, late amber, overdue red, died red, aborted red). */
export type StatusKind = 'awaiting' | 'active' | 'done' | 'late' | 'overdue' | 'died' | 'aborted';
/** Status: `word` (dot and word, inline), or `chip` (filled badge in a row). `kind` picks tone and icon; `tone` alone still works. */
export interface StatusProps { text: string; kind?: StatusKind; tone?: Tone; variant?: 'word' | 'chip'; /** chip only: a registry icon name, default from kind */ icon?: string; id?: string; className?: string; strs?: Strs<'text'>; args?: StrArgs<'text'> }
/** ConditionTag: a recorded health condition with its care level. */
export interface ConditionTagProps {
  name?: string;
  /** `Day 3` or `12 days` */
  day?: string;
  care?: 'attention' | 'ongoing' | 'resolved' | 'notice';
  /** care 'attention' only; default monitor. variant 'compact': 'act' | 'watch' | 'ongoing' (hospital and treat read as act, monitor as watch). */
  level?: 'monitor' | 'treat' | 'hospital' | 'act' | 'watch' | 'ongoing';
  /** the care-level word, localized by the caller */
  careText?: string;
  /** the short visible word for treat and hospital (default Treat, Hospital) */
  levelText?: string;
  /** a tag that will be removed on save: struck name, muted */
  pending?: boolean;
  /** detail only */
  note?: string;
  /** a registry glyph name; compact shows it only for watch and ongoing (act always shows the "!") */
  icon?: string; variant?: 'tag' | 'detail' | 'mark' | 'compact'; id?: string; className?: string;
  strs?: Strs<'name' | 'day' | 'careText' | 'note'>; args?: StrArgs<'name' | 'day' | 'careText' | 'note'>;
}
/** Row · animal, right side: a state (figure over word) or one line of compact condition tags. */
export type AnimalRight =
  | { kind: 'state'; figure?: string; word?: string; /** act: red, with the "!" icon · live: bold · soon: ink figure, muted word · settled: muted */ level: 'act' | 'live' | 'soon' | 'settled'; strs?: Strs<'figure' | 'word'>; args?: StrArgs<'figure' | 'word'> }
  | { kind: 'tags'; /** Drawn most urgent first (act, watch, ongoing), stable inside a level. */ tags: { name: string; icon?: string; level: 'act' | 'watch' | 'ongoing' }[] };
export interface StatusLineOptions {
  /** A persistent role=status region, mounted empty: its content waits in a <template> until liveFill() or announce(). */
  live?: boolean;
  /** 'dot' puts `·` between tokens. */
  sep?: 'dot' | '';
  mono?: boolean;
  tight?: boolean;
  id?: string;
  className?: string;
}
export interface BannerProps {
  /** danger: red wash and border, red 700 headline (an irreversible act, a terminal fact).
   *  correction: amber review; notice: pending state such as offline upload. */
  tone?: 'danger' | 'correction' | 'notice';
  door?: { action?: string; value?: string; label?: string; text?: string };
  icon?: string;
  size?: 'small' | 'inline' | 'card' | '';
  state?: string;
  reason?: string;
  detail?: string | { html: string };
  headline: string | { html: string };
  /** Supporting line under the headline: what it costs, or the stamp. */
  consequence?: string | { html: string };
  /** correction: the live change summary (`stillborn 1 → 0`), tokens with the corrected values amber. After Clear: `Cleared` with Undo. */
  summary?: string | Token[] | null;
  /** Text actions on the summary row (Clear; after it, Undo). */
  actions?: FieldAction[] | string;
  /** No summary: the banner itself is the one live region (it appears in answer to a choice). */
  live?: boolean;
  /** Stable id; the summary region is `<id>-summary`. */
  id?: string;
  className?: string;
  strs?: Strs<'headline' | 'consequence' | 'summary'>;
  args?: StrArgs<'headline' | 'consequence' | 'summary'>;
}
/** pending: this photo waits to upload (an amber dot on the tile, and its spoken label says so). */
export interface PhotoItem { id?: string; src?: string; alt?: string; pending?: boolean }
export interface PhotosProps {
  adding?: boolean;
  disabledReason?: string;
  preview?: 'pressed' | '';
  label?: string;
  optional?: string;
  /** The count and upload state beside the label: `3 attached · 1 waiting to upload`. */
  count?: Token | Token[] | null;
  /** false: nothing to attach to yet; the camera is floor-gray (aria-disabled, data-reason="inactive"), its tap answered. */
  active?: boolean;
  items?: PhotoItem[];
  /** Default 12; at max the camera grays the same way (data-reason="full"). */
  max?: number;
  /** Default 'photo-add'. */
  action?: string;
  /** Default 'photo-view': a thumbnail opens the viewer (where Delete lives, while drafting only). */
  viewAction?: string;
  key?: string;
  /** The answer line under the header row (role=status, always mounted). */
  hint?: string;
  /** denied (camera permission) · too-large: the card's own registered message, amber (it wins over hint). cancelled: nothing is said. */
  error?: '' | 'denied' | 'too-large' | 'cancelled';
  /** Stable id: the camera is `<id>-camera`, thumbnails `<id>-thumb-<n>`. */
  id?: string;
  className?: string;
  /** camera, thumb and thumbPending are aria-labels (thumb gets {n}); index is a thumbnail's fallback number. */
  strs?: Strs<'label' | 'optional' | 'hint' | 'camera' | 'thumb' | 'thumbPending' | 'index'>;
  args?: StrArgs<'label' | 'optional' | 'hint' | 'camera'>;
}
export type ButtonRegister = 'primary' | 'secondary' | 'tool' | 'text' | 'danger' | 'caution';
export interface ButtonProps {
  /** Text register only: 'start' puts the word on the content edge, 'end' ends it on the right edge; default centred in its target. */
  align?: 'start' | 'end';
  icon?: IconHtml;
  disabled?: boolean;
  label: string;
  /** primary: the one commit (ink) · secondary: an exit (outlined) · tool: a mid-sheet act (slim, outlined, with its icon) ·
   *  text: the bare word (13/700 `ink-2`, ≥48px, no container) · danger. Default secondary; unknown values warn in dev. */
  register?: ButtonRegister;
  action?: string;
  value?: string;
  /** The waiting face: aria-disabled (never disabled), focusable; guard() answers the tap. Every register, text included. */
  waiting?: boolean;
  /** Sent, until the host settles: aria-disabled + aria-busy (a row's one-tap after its first tap). */
  busy?: boolean;
  /** The id of a line that describes the button (a hold's visible progress); a waiting button gets no reason line. */
  describedby?: string;
  labelledby?: string;
  id?: string;
  attrs?: SafeAttrs;
  className?: string;
  strs?: Strs<'label'>;
  args?: StrArgs<'label'>;
}
/** unknown: the answer never came — terminal; the act is never offered again from this button. */
export type HoldPhase = 'idle' | 'holding' | 'armed' | 'pending' | 'done' | 'unknown';
export interface HoldButtonProps {
  label: string;
  /** The Farrowing caption (`HOLD TO END`); holding retains it; armed and result phases show instructions. */
  caption?: string;
  action?: string;
  value?: string;
  /** danger (default; an ink sweep) or primary (Lock; a paper sweep), both at `hold-sweep-opacity`. */
  tone?: 'danger' | 'primary';
  phase?: HoldPhase;
  /** Waiting: aria-disabled; a press is answered (guard + onRefused), never held. */
  waiting?: boolean;
  describedby?: string;
  /** A status line outside the thumb's footprint (above the bar) that echoes the progress. */
  statusId?: string;
  id?: string;
  className?: string;
  strs?: Strs<'label' | 'caption'>;
  args?: StrArgs<'label' | 'caption'>;
}
export type HoldCue = null | 'keep' | 'tap' | 'released' | 'disarmed' | 'again' | 'early' | 'pending' | 'done' | 'failed' | 'unknown';
export type HoldEvent = 'down' | 'leave' | 'cancel' | 'blur' | 'escape' | 'elapsed' | 'timeout'
  | { type: 'up'; held: number } | { type: 'key'; at: number; repeat?: boolean } | { type: 'settle'; outcome: 'done' | 'failed' | 'unknown' };
export interface HoldBindOptions {
  selector?: string;
  /** Default: the `--hold-commit` token (850ms). */
  ms?: number;
  /** Default: the `--hold-arm` token (5000ms). */
  armMs?: number;
  /** The least time between arming and the committing press (400ms). */
  minArm?: number;
  /** Pointer slop before a hold counts as left (20px). */
  slop?: number;
  /** Cue → string id for the caption and the status line. */
  cues?: Partial<Record<Exclude<HoldCue, null>, string>>;
  t?: (id: string) => string;
  /** navigator.vibrate: 40ms on commit, [15, 60, 15] on release. Default true. */
  vibrate?: boolean;
  onPhase?: (el: HTMLElement, phase: HoldPhase, cue: HoldCue) => void;
  onCommit?: (el: HTMLElement) => void;
  onRefused?: (el: HTMLElement) => void;
  now?: () => number;
}
export interface RadioOption { value: string; label: string; meta?: string; /** Latin and digit codes only (warns in dev otherwise). */ mono?: boolean; strs?: Strs<'label' | 'meta'>; args?: StrArgs<'label' | 'meta'> }
export interface ChoiceRadiosProps {
  /** Candidate, opt-in. `layout: 'inline'`: 'key' draws each option as a boxed key in the Stepper row's right column (the chosen key takes a 2px ink ring); 'row' draws outlined pills beside the label. `layout: 'rows'`: 'flat' draws the rows with no panel (60px, a line under each, a thin ring on the right), for a recorded outcome inside a form. */
  face?: 'default' | 'key' | 'row' | 'flat';
  /** Hide only the field label when an enclosing optional row already names it; accessible label and Clear remain. */
  labelHidden?: boolean;
  disabled?: boolean;
  reason?: string;
  pressed?: boolean;
  label: string;
  /** Makes the field optional: while a value is chosen, a `Clear` text action (data-action "<action>-clear") shows. */
  optional?: string;
  options: RadioOption[];
  selected?: string;
  /** Default 'choose'. */
  action?: string;
  /** Written as data-field. */
  key?: string;
  /** rows (default): 60px ChoiceList rows with a visible radio. inline: label left, two or three short options right, one row. */
  layout?: 'rows' | 'inline';
  lead?: string;
  /** The Clear label (default "Clear"). */
  clear?: string;
  /** Stable id; Clear is `<id>-clear`. */
  id?: string;
  className?: string;
  strs?: Strs<'label' | 'optional' | 'clear'>;
  args?: StrArgs<'label' | 'optional'>;
}
/** The shared row fields (row, rowSelect, rowAction). */
export interface RowCopyProps {
  variant?: "navigation" | "animal" | "door-act" | "scope" | "summary-count" | "record" | "tick" | "plain" | "select-door";
  /** A leading tick for a row ticked in place: due (empty ring) or ticked (check disc). Saved is a Done chip, not a mark. */
  mark?: "due" | "ticked";
  reason?: string;
  disabled?: boolean;
  title?: string | Token[];
  description?: string | Token[];
  /** A leading mono identifier (crate `A02`) at `identifier-strong`, in a `row-code-min` column. Not with an icon. */
  code?: string;
  /** Line 2 in mono (the row law). */
  mono?: boolean;
  /** The row's one status chip (a Status word). Not with trailing. */
  chip?: StatusProps;
  /** Title and line 2 wrap instead of truncating. */
  wrap?: boolean;
  tight?: boolean;
  id?: string;
  className?: string;
  attrs?: SafeAttrs;
  strs?: Strs<'title' | 'description' | 'code'>;
  args?: StrArgs<'title' | 'description' | 'code'>;
}
export interface RowSelectProps extends RowCopyProps { inputAttrs?: SafeAttrs; checked?: boolean; /** Default 'select'. */ action?: string; value: string; /** With code: an animal's right side, as Row · Animal (a list that only chooses animals). */ right?: AnimalRight | null; contextWidth?: string }
export interface RowActionProps extends RowCopyProps {
  /** The door (the copy, with an inline ›). */
  action: string;
  value?: string;
  /** The one-tap. Named by its label plus the row title. busy: the pending face until the host settles. */
  act: ButtonProps;
}

export interface SentriUI {
  status(props: StatusProps): string;
  conditionTag(props: ConditionTagProps): string;
  /** Fits the tag line of every animal row under `root` (default document): tags shown most urgent first until the line is full, the rest fold into +N. Call after render, fonts and resize. */
  rowFitTags(root?: ParentNode): void;
  statusLine(tokens: Token[], options?: StatusLineOptions): string;
  /** The tokens as HTML, for announce() into a region the host holds. */
  statusText(tokens: Token[], options?: { sep?: 'dot' | ''; tight?: boolean }): string;
  /** Clear a live region, then set it (default after 60ms), so the change is announced. */
  announce(el: Element, html: string, options?: { delay?: number; then?: (el: Element) => void }): void;
  /** Fill every empty live region under scope from its <template> (call once after inserting card markup). */
  liveFill(scope: Element, options?: { delay?: number; then?: (el: Element) => void }): void;
  banner(props: BannerProps): string;
  photos(props: PhotosProps): string;
  /** The optional input: label · muted "Optional" · trailing icon action. `action` asks the host to open the editor; `inline` reveals the field under the row. */
  /** How far a sheet's resting bottom sits under the visible viewport's bottom (the keyboard lift, px, never negative). */
  keyboardLift(sheetBottom: number, lift: number, viewBottom: number): number;
  optionalRow(props: { label: string; value?: string; icon?: string; editIcon?: string; action?: string; key?: string; inline?: string; open?: boolean; optionalWord?: string; editLabel?: string; disabled?: boolean; className?: string; face?: 'row'; attrs?: Record<string, string> }): string;
  button(props: ButtonProps): string;
  /** The persistent status line (row-title size) that says why a waiting button waits. */
  /** For delegated clicks: true when the control is aria-disabled; answers it (its described lines flash and re-announce). */
  guard(el: Element | null, options?: { answer?: boolean; flash?: number }): boolean;
  /** Focus target only if focus is still inside leaving (a banner at its Undo timeout); returns whether it moved focus. */
  handFocus(leaving: Element, target: HTMLElement | null): boolean;
  holdButton(props: HoldButtonProps): string;
  /** The hold's rules: commit is true exactly once; repeats are ignored; a second press sooner than minArm is 'early'. */
  /** A press past armedAt + arm is a fresh first press (re-arms, never commits). */
  holdStep(state: { phase?: HoldPhase; armedAt?: number | null }, event: HoldEvent, options?: { minArm?: number; arm?: number }): { phase: HoldPhase; armedAt: number | null; commit: boolean; cue: HoldCue };
  /** Wires every hold under root; owns data-phase, aria-disabled and aria-busy. */
  holdBind(root: Element, options?: HoldBindOptions): { settle(el: Element, outcome: 'done' | 'failed' | 'unknown'): HoldPhase; destroy(): void };
  readonly HOLD: { commit: number; arm: number; minArm: number; slop: number; vibrateCommit: number; vibrateRelease: number[] };
  choiceRadios(props: ChoiceRadiosProps): string;
  /** The radio keyboard model: the value the key moves to, or null. */
  radioNext(values: string[], current: string, key: string): string | null;
  /** Arrow keys select and focus inside every radiogroup under root; onChange re-renders. */
  radioBind(root: Element, options?: { onChange?: (field: string, value: string) => void }): { destroy(): void };
  rowSelect(props: RowSelectProps): string;
  /** Select + door: a checkbox and an opening door as sibling targets. */
  rowSelectDoor(props: RowCopyProps & { checked?: boolean; action?: string; value: string; openAction?: string; openValue?: string; label?: string; doorClass?: string; inputAttrs?: SafeAttrs; contentHtml?: string; right?: AnimalRight; contextWidth?: string; /** Group form: a registry glyph before the name. */ lead?: IconName; /** Group form: a count field after the door. With an openAction it opens a keypad instead. */ count?: { value: number | string; idle?: boolean; openAction?: string; attrs?: SafeAttrs } }): string;
  rowAction(props: RowActionProps): string;
  /** From a 'change' event on a rowSelect: { value, checked, action }, or null. */
  rowSelectChange(event: Event | { target: unknown }): { value: string; checked: boolean; action: string } | null;
  stepper(props: StepperProps): string;
  measure(props: MeasureProps): string;
  numpad(props: NumpadProps): string;
  /** Apply one key; `dead` says which dead tap to answer in the hint line. */
  numpadInput(state: NumpadState, key: NumpadInputKey, limits?: NumpadLimits): Required<NumpadState> & { dead: null | 'full' | 'point' | 'empty' };
  /** A scan replaces whatever is typed or suggested; invalid (not digits, wrong length) keeps the state with dead 'scan'. */
  numpadScan(state: NumpadState, scanned: string, limits?: { maxLength?: number }): Required<NumpadState> & { dead: null | 'scan'; scanned: boolean };
  /** The committed value: `16.` → `16`, weights lose leading zeros, empty → null (missing). */
  numpadCommit(value: string, options?: { decimals?: number }): string | null;
  /** Hardware keyboard / wedge scanner → pad key; Enter returns 'enter' and never commits. */
  numpadKey(event: Pick<KeyboardEvent, 'key'>): NumpadKey | 'enter' | null;
  /** Wedge-scanner bursts (≥ minKeys digits, each ≤ gap ms apart, ending in Enter) go to onScan once; other keys to onKey. */
  numpadScanner(options: { onKey?: (key: NumpadKey) => void; onScan?: (digits: string) => void; gap?: number; minKeys?: number; now?: () => number; later?: (f: () => void, ms: number) => unknown; cancel?: (handle: unknown) => void }): { handle(event: Pick<KeyboardEvent, 'key'>): boolean; flush(): void };
  heading(props: HeadingProps): string;
  panel(content: string, options?: PanelOptions & { ds?: string }): string;
  facts(items: Fact[], options?: { columns?: 1 | 2 | 3; className?: string; variant?: 'record' | 'figures'; panel?: boolean }): string;
  row(props: RowProps): string;
  /** One action as an icon well over one word (More actions' everyday verbs). The accessible name is the word, then `title` (the full action name) when it does not already hold the word. */
  rowTile(props: { label: string; title?: string; icon?: string; action?: string; value?: string; tone?: 'danger' | ''; attrs?: Record<string, string>; className?: string; /** greyed in place: a real disabled button, no press (owner, 2026-11-06) */ disabled?: boolean; /** why, read in the accessible name only */ reason?: string }): string;
  /** Tiles in one panel: always two rows split evenly, at most five across, danger last; over ten, nine plus `more`. */
  rowGrid(tiles: Array<{ label: string; title?: string; icon?: string; action?: string; value?: string; tone?: 'danger' | ''; attrs?: Record<string, string> }>, options?: { more?: { action: string; value?: string; label?: string; title?: string } | null; expanded?: boolean; label?: string; className?: string }): string;
  rowGroup(content: string, options?: { title?: string; level?: number; className?: string; strs?: Strs<'title'>; args?: StrArgs<'title'> }): string;
  /** Today · Yesterday · weekday within a week · "Jul 8" (with the year when not this year). */
  logDay(at: Date | number | string, options?: LogDayOptions): string;
  /** "07:14 · G.H"; a missing time or author is left out. */
  logStamp(at?: Date | number | string, by?: string): string;
  /** Flat entries with `at` become newest-first day groups; undated entries go last under `earlier`. */
  logGroups(entries: LogEntry[], options?: LogDayOptions & { earlier?: string }): LogGroup[];
  log(groups: LogGroup[], options?: { empty?: string; kind?: 'day' | 'categorised'; correctedLabel?: string; className?: string; strs?: Strs<'empty'>; args?: StrArgs<'empty'> }): string;
  field(props: { label?: string; control?: string; className?: string; ds?: string; variant?: 'text' | 'number' | 'textarea'; value?: string; unit?: string; hint?: string; error?: string; disabled?: boolean; reason?: string; id?: string; placeholder?: string; labelHidden?: boolean; focus?: boolean; /** The muted "Optional" word beside the label (true: registry ds.field.optional; a string: the word already localized). */ optional?: boolean | string }): string;
  pickerField(props: PickerFieldProps): string;
  pickerOptions(props: { options: PickerOption[]; selected?: string | string[]; action?: string; className?: string; variant?: 'single' | 'multi'; loading?: boolean; error?: string }): string;
  pickerBody(props: PickerBodyProps): string;
  /** A drawer with levels (owner ruling B, 2026-10-16). Spread title, cross and rows into sheet(); hand levelBack to the footer
      (pickerFooter({ back }) or sheetFooter({ back })). title: the level's name (the root: `title`). cross: the ✕ that closes the
      whole drawer (closeAction, default 'dismiss'). levelBack: below the root { action: stepAction, value: the path length to
      keep } (up one level); at the root { action: backAction } (leave, keeping the draft). */
  pickerHead(props: { items: unknown[]; path?: string[]; title?: string; stepAction?: string; backAction?: string; closeAction?: string }): { title: SheetText; cross: { action: string; label: SheetText }; levelBack: { action: string; value?: string }; rows: number };
  /** waiting: Done waits (nothing ticked and nothing applied). back: pickerHead().levelBack (up a level; leaves at the root). */
  pickerFooter(props?: { selected?: string[]; multi?: boolean; waiting?: boolean; back?: { action: string; value?: string } | null; backAction?: string; doneAction?: string; strs?: Strs<'back' | 'done'>; args?: StrArgs<'back' | 'done'> }): string;
  chooserList(content: string, options?: { tone?: 'flat' | 'inset'; className?: string; ds?: string }): string;
  choiceRow(props: ChoiceRowProps): string;
  /** radio (candidate): the panel is a radiogroup labelled by the heading. */
  choiceGroup(rows: string | string[], options?: { title?: string; /** A registry glyph before the title (clock, grid, tag, health). */ icon?: string; lead?: string; className?: string; radio?: boolean; /** Raw HTML at the heading's right end (a radio field's Clear). */ aside?: string; id?: string; strs?: Strs<'title'>; args?: StrArgs<'title'> }): string;
  /** While value is set, a Clear text action empties the field and fires `input`. args fill the strs ({ level } for ds.picker.search_in). */
  /** The shared search field (searchBox) in a picker or a list: glyph, ✕ Clear while typing (the host's clear.action, else it empties the field and fires input), scan when the host has a reader. */
  choiceSearch(props?: { label?: string; placeholder?: string; value?: string; attrs?: SafeAttrs; scan?: { action: string; label?: string } | null; clear?: { action?: string; label?: string }; strs?: Strs<'label' | 'placeholder'>; args?: Record<string, unknown> }): string;
  /** Find's search field (Lookup): a box holding the search glyph, the host's <input>, ✕ Clear while it holds text, the scan glyph when scan is given. choiceSearch draws the same look on the host's own input. */
  /** TaskDock: a task page's bottom bar (Farrowing's room dock): the framed place, the one primary tool, icon tools; content replaces them for a host's own bar. */
  taskDock(props?: { label?: string; place?: { action: string; label: string; icon?: string; aria?: string; value?: string } | null; primary?: { action: string; label: string; icon?: string; value?: string; attrs?: SafeAttrs } | null; tools?: { action: string; icon: string; label: string; className?: string; value?: string }[]; content?: string; className?: string }): string;
  searchBox(props?: { input?: string; value?: string; scan?: { action: string; label?: string } | null; clear?: { action?: string; label?: string }; tag?: string; className?: string }): string;
  toast(title: string, options?: { detail?: string; tone?: 'done' | 'offline' | 'notice' | 'attention'; standing?: { action?: string; value?: string; label?: string } | null; /** The floating toast as a door with a chevron. */ door?: { action?: string; value?: string; label?: string } | null; /** A ✕ at the left; the toast stays until closed. */ dismiss?: { action?: string; label?: string } | null; strs?: Strs<'title' | 'detail'>; args?: StrArgs<'title' | 'detail'> }): string;
  choiceEmpty(text: string, options?: { strs?: Strs<'text' | 'title'>; args?: StrArgs<'text' | 'title'>; title?: string; icon?: string }): string;
  segment(props: SegmentProps): string;
  filterChips(props: { items: { value: string; label: string; count?: string | number; checked?: boolean; disabled?: boolean; aria?: string }[]; action?: string; key?: string; label?: string; state?: string; reason?: string }): string;
  iconButton(props: IconButtonProps): string;
}

/** Sheet: drawer | page | dialog. A text slot is a string, { text, str, args } (the string registry's twin) or { html } (trusted markup). */
export type SheetText = string | { text?: string; str?: string; args?: Record<string, unknown>; html?: string };
/** A Button spec for a footer; `waiting` draws the waiting face (aria-disabled), `describedby` is wired by sheetFooter's status. */
export interface SheetAction { label: SheetText; action?: string; value?: string; register?: 'primary' | 'secondary' | 'tool' | 'text' | 'danger'; waiting?: boolean; busy?: boolean; describedby?: string; className?: string; attrs?: SafeAttrs }
/** A line of text slots joined by { sep: true }; { strong: true } draws a figure in ink. */
export type SheetParts = Array<SheetText | { sep: true } | { text: string; strong?: boolean; tone?: 'amber' | 'red' | 'green' }>;
/** The header line: a route (the subject chip opening the animal, then at most two muted identity facts), one fact, or a colour key for a colour-coded body (owner, 2026-10-14): plain text, never tappable. */
export type HeaderLine =
  | { chip: { id: SheetText; action?: string; value?: string; label?: SheetText }; facts?: Array<SheetText | SheetParts> }
  | { text: SheetText | SheetParts }
  | { key: Array<{ fill: string; count: number | string; label: string }> };
export interface SheetProps {
  /** Page only (Headers law, owner 2026-10-20): the page header's one action at the top right, an IconButton's props. */
  pageAction?: Record<string, unknown> | null;
  /** drawer (default): over the page, sized to its content, a handle, the sheet header (centred title, line, hairline) · page: the whole canvas, the page header (Back top left, title, line), no Back in the footer · dialog: one small decision rising from the bottom. */
  variant?: 'drawer' | 'page' | 'dialog';
  /** Drawer only: '' (default) is a content or input drawer, white with tinted cards; 'menu' is a drawer whose every row is an option or a verb (Choose a unit, More actions, Go to pen), the tint with white cards. See SURFACES.md. */
  surface?: '' | 'drawer' | 'menu';
  title: SheetText;
  /** The header line (Headers law): absent by default. A route (the subject chip, then up to two identity facts the task's budget.md names) or one fact. */
  line?: HeaderLine | null;
  /** Drawer only, the header's corner action (owner, 2026-10-14): Clear or Reset as quiet text at the top right, a 48px target vertically centred on the title + line. Pass it only while there is something to clear or reset. */
  corner?: { label: SheetText; action?: string; value?: string; attrs?: SafeAttrs } | null;
  /** Drawer only: a ✕ at the top left, centred like `corner`. A drawer with levels carries it at every level: it closes the whole drawer (owner ruling B, 2026-10-16; pickerHead().cross). */
  cross?: { action?: string; value?: string; label?: SheetText } | null;
  /** Page only: the header's Back (top left). Default { action: 'back' }. */
  back?: { action?: string; value?: string; label?: SheetText } | null;
  /** Dialog only: its one description line. */
  description?: SheetText | SheetParts;
  /** A glyph name before a dialog's title. */
  icon?: IconName;
  /** Ignored (the ✕ is `cross`). Kept for old callers. */
  close?: { action?: string; value?: string; label?: SheetText };
  /** Raw HTML before the titles (legacy). */
  lead?: string;
  /** Raw HTML between the head and the body that does not scroll (a filter bar). */
  above?: string;
  body?: string;
  bodyClass?: string;
  /** A sheetFooter() string; false for none (a picker that drills by its lead control). Default: Back alone. */
  footer?: string | false;
  /** Drawer max height: compact 42% · short 58% · medium 76% (default) · long 85%. */
  size?: 'compact' | 'short' | 'medium' | 'long';
  /** content (default): as tall as the content, up to size · full: held at size for content that grows as the worker taps ·
      hold: a drawer with levels keeps one height, `holdRows` rows plus its chrome, up to size. */
  sizing?: 'content' | 'full' | 'hold';
  /** With sizing 'hold': the rows the tallest level needs (pickerHead().rows). */
  holdRows?: number;
  label?: SheetText;
  /** Written as data-view for the host. */
  view?: string;
  className?: string;
  id?: string;
  /** Overlay layer: z = base + 10 × layer (scrim 2, drawer 3, page 5, dialog 8). Overlays after a sheet in the phone rise a layer on their own. */
  layer?: number;
  inert?: boolean;
  /** Page: trusted markup for the status bar. */
  bar?: string;
  /** Drawer: the scrim's action / label, or false to omit it. */
  scrim?: { action?: string; value?: string; label?: SheetText } | false;
  attrs?: SafeAttrs;
}
export interface SheetFooterProps {
  /** Back, the footer's exit; `false` for none. Default { action: 'back' }. */
  back?: { action?: string; value?: string; label?: SheetText } | false;
  /** The primary on the right: a Button spec, or trusted HTML. */
  primary?: SheetAction | string;
  /** A hold-to-commit in place of the primary. */
  hold?: { label: SheetText; caption?: SheetText; action?: string; value?: string; tone?: 'danger' | 'primary'; phase?: string; waiting?: boolean; statusId?: string; describedby?: string };
  /** The one line above the bar: why the primary waits. Drawn whenever the primary / hold is waiting or the line has an action; visible: false keeps it read-only. */
  status?: string | { text?: string; str?: string; args?: Record<string, unknown>; id?: string; tone?: 'amber' | 'red'; visible?: boolean; action?: SheetAction };
  /** Trusted footer markup in place of back / primary / hold (a host's own two controls). */
  content?: string;
  className?: string;
}
export interface SentriUI {
  sheet(props: SheetProps): string;
  /** The page header: Back (48px) top left, the title, the optional header line, 24px to the body. TaskHeader draws it too. */
  pageHeader(props: { title: SheetText; back?: { action?: string; value?: string; label?: SheetText }; line?: HeaderLine | null; level?: 1 | 2; ds?: string; className?: string; action?: string | Record<string, unknown> | null }): string;
  /** The header line alone (a host that draws its own header slot). */
  headerLine(line: HeaderLine | null): string;
  sheetFooter(props?: SheetFooterProps): string;
  backButton(props?: { action?: string; value?: string; label?: SheetText; className?: string }): string;
  scrim(props?: { action?: string; value?: string; label?: SheetText; layer?: number }): string;
}

export interface SentriIcons {
  /** name → SVG path data on a 24×24 grid. */
  readonly paths: Readonly<Record<IconName, string>>;
  readonly aliases: Readonly<Record<string, IconName>>;
  /** `<svg viewBox="0 0 24 24" aria-hidden="true"><path d=…/></svg>`; an unknown name warns and returns an empty svg. */
  icon(name: IconName): string;
}

export type IconName =
  | 'more' | 'monitor' | 'treat' | 'hospital' | 'profile' | 'chart' | 'origin' | 'back' | 'chevron' | 'close'
  | 'measure' | 'check' | 'note' | 'feed' | 'link' | 'condition' | 'weight' | 'search' | 'grid' | 'scan' | 'clock'
  | 'alert' | 'signal' | 'battery' | 'filter' | 'minus' | 'plus' | 'record' | 'camera' | 'edit' | 'wrench'
  | 'details' | 'calendar' | 'bookmark' | 'transfer' | 'down' | 'arrow' | 'place' | 'home' | 'toolbox' | 'spark'
  | 'heat' | 'pregnancy' | 'farrow' | 'barn' | 'return' | 'send' | 'health' | 'temperature' | 'humidity' | 'air'
  | 'upload' | 'offline' | 'backspace' | 'arrow-down'
  | 'tag-off' | 'pig' | 'lungs' | 'head' | 'skin' | 'leg' | 'tail' | 'gut' | 'repro' | 'drop' | 'bone' | 'pill' | 'bug';

declare global {
  interface Window { SentriUI: SentriUI; SentriIcons: SentriIcons }
}

export interface RangeSliderProps { min?:number; max?:number; step?:number; value?:[number,number]; title?:string; icon?:string; key?:string; names?:[string,string]; labels?:[string,string]; format?:(value:number)=>string; summary?:(from:number,to:number)=>string; ends?:string[]; className?:string }
export interface FilterSheetProps { title?:string; sections?:{title?:string;icon?:string;content?:string;help?:string}[]; body?:string; apply?:{label?:string;action?:string}; reset?:{label?:string;action?:string}|false; backAction?:string; backLabel?:string; closeAction?:string; className?:string; size?:'compact'|'short'|'medium'|'long'; label?:string }
export interface SentriUI { rangeSlider(props?:RangeSliderProps):string; filterSheet(props?:FilterSheetProps):string }

/** A pen's status on the map. act: needs the worker. live: farrowing. plain: has sows the list shows. hidden: has sows the current tab or filter hides. A pen missing from pens is empty. */
export type PenLevel = 'act' | 'live' | 'plain' | 'hidden';
/** whole / byPen: the footer button's two words (Whole room, Pen by pen); pens: a shared tile's name ('Pens A11–20'). */
export interface PenMapLabels { map?: string; act?: string; live?: string; plain?: string; empty?: string; hidden?: string; counted?: string; notCounted?: string; onRecord?: string; emptyValue?: string; pen?: (code: string) => string; pens?: (range: string) => string; whole?: string; byPen?: string }
/** A lane of the room as the farm layout describes it: runs of one pen type each, in order from the main door. */
/** size: the pen type's length along the lane in cm (the layout type's w); tiles are as tall as their pens are long against the room's other pens. */
export interface PenMapRun { n: number; type?: string; size?: number }
export interface PenMapLane { letter?: string; n?: number; runs?: PenMapRun[] }
export interface PenMapProps {
  /** Column letters, in order (every lane `depth` pens), or the lanes with their runs (lanes of any length, runs of pen types). */
  lanes?: Array<string | PenMapLane>;
  /** Rows (pens per lane) for letter lanes. Pen codes are the lane then the row: B3, A120. */
  depth?: number;
  /** Rows of pens across the room (the layout's end rows): before the lanes (`door`) or after them (`far`, default), folded under the lanes, four across at most, counted from lane A's side. */
  rows?: Array<{ letter?: string; at?: 'far' | 'door'; runs: PenMapRun[] }>;
  /** Pens on their own (drawn, any shape): a column each beyond the last lane, at `row` or at the end. */
  apart?: Array<{ code: string; row?: number }>;
  /** Which side lane A is on as you walk in at the main door (default left). */
  aSide?: 'left' | 'right';
  /** Where the main door is across the top of the room (default middle). */
  entranceAt?: 'left' | 'middle' | 'right';
  /** A door at the far end of the lanes: the band that ends the map. */
  backDoor?: string | { label?: string; at?: 'left' | 'middle' | 'right' } | null;
  pens?: Record<string, PenLevel>;
  /** Recount tiles: all physical pens open, with an observed or recorded number. Missing entries are empty. */
  counts?: Record<string, { count: number; counted?: boolean }>;
  /** An optional progress card and key before the map. done is the occupied pens counted so far and total is the occupied pens in scope. */
  overview?: { done: number; total: number; label: string; detail?: string };
  /** The pen the map opens centred on. */
  current?: string;
  /** The chosen tile in a destination picker. */
  selected?: string;
  /** Pen code to accessible reason for a tile that cannot be chosen. */
  disabled?: Record<string, string>;
  /** A destination picker can put the view toggle beside Entrance. */
  /** The data-action of every tile that can be opened; its data-value is the pen code. */
  action?: string;
  /** Names this map for the peek registry; give each map on a page its own. */
  key?: string;
  entrance?: string;
  labels?: PenMapLabels;
  /** The hold-to-peek card for a pen, as HTML (see penPeek). Without it a hold does nothing. */
  peek?: (pen: string) => string;
  className?: string;
}
/** more: one quiet line after the rows when a pen has more than the card shows ("+12 more"). */
export interface PenPeekProps { title?: string; meta?: string; rows?: RowProps[]; more?: string }
/** depth, rangeSize and label are no longer read (the range control is gone, 2026-11-03). */
export interface PenMapFooterProps { back?: { action?: string; value?: string; label?: SheetText }; depth?: number; rangeSize?: number; label?: string }
export interface SentriUI {
  penMap(props?: PenMapProps): string;
  /** The items of the sheet's key line (`sheet({ line: { key: penMapKey({ pens, words }) } })`): the count of pens at each coloured level; a level with none is left out. */
  penMapKey(props?: { pens?: Record<string, PenLevel>; words?: { act?: string; live?: string } }): Array<{ fill: string; count: number; label: string }>;
  penPeek(props?: PenPeekProps): string;
  /** Back. A map more than two screens tall adds Whole room beside it when it mounts. */
  penMapFooter(props?: PenMapFooterProps): string;
  /** Mounts the maps under a node; a map is also mounted by itself when it enters the document. */
  penMapMount(scope?: ParentNode): void;
}

/** Lookup (components/Lookup): Find and Scan, the two ways to reach an animal by her ear tag. */
/** A pen card inside a unit: the pen code (its typed part marked by `query`) and how many are listed ("2 pigs") in its header. */
export interface LookupPen { title: string; meta?: string; query?: string; rows: string[] }
/** A unit under its plain heading: `rows` as one card, or `pens` as one card each (Inspection's unit list). */
export interface LookupGroup { title: string; rows?: string[]; pens?: LookupPen[] }
export interface FindPageProps {
  query?: string; placeholder?: string; label?: string;
  /** The results area's HTML: findResults(...). */
  results?: string;
  /** The scan icon in the field; null when the host has no reader. */
  scan?: { action: string; label?: string } | null;
  clear?: { action: string; label?: string }; cancel?: { action: string; label?: string };
  /** Attributes for the input, which always carries data-find-input. */
  inputAttrs?: SafeAttrs;
  /** The host's status bar, drawn inside the white page. */
  bar?: string; className?: string;
  /** A multi-select host that searches and scans on this page (Home): scanBar(...) in the field's place while the reader is on. */
  scanning?: string;
  /** The count and Actions once a pig is ticked: sheetFooter(...). */
  footer?: string;
}
export interface ScanState { fresh?: Record<string, number>; last?: string }
export interface ScanPageProps {
  title?: string; back?: { action?: string; label?: SheetText };
  /** 'list' (default): reads are listed (a multi-select host ticks each as she is read). 'open': a single-action task opens her on each read, so nothing is listed. */
  read?: 'list' | 'open';
  connected?: boolean; listening?: boolean;
  /** One card per unit, the worker's unit first; rows are the context's own select + door animal rows, each with data-scan-tag. */
  groups?: LookupGroup[];
  /** How many rows are ticked; with any, the footer is the count and Actions. */
  picked?: number; selected?: (n: number) => string;
  /** The count and Actions; or a multi-select task's own actions, shown directly (the last is primary). */
  actions?: { action: string; label?: string } | { label: string; action: string; value?: string; register?: string }[];
  toggle?: { action: string; stop?: string; resume?: string };
  empty?: { title?: string; text?: string; stoppedTitle?: string; stoppedText?: string; offTitle?: string; offText?: string };
  bar?: string; className?: string;
}
export interface SentriUI {
  lookupGroups(groups: LookupGroup[], opts?: { variant?: 'find' | 'scan' }): string;
  findPage(props?: FindPageProps): string;
  /** The hint before typing, the no-match line, or the unit cards. */
  findResults(props?: { query?: string; groups?: LookupGroup[]; hint?: string; none?: string }): string;
  /** A result row: the tag (the typed part marked) over where the animal is, and the host's right side: the task's state for a pig on its list, her condition tags (or nothing) for any other. */
  findRow(props?: { code?: string; place?: string; query?: string; action?: string; value?: string; className?: string; right?: AnimalRight | null; contextWidth?: string; markPlace?: boolean }): string;
  findMark(text: string, query: string): string;
  scanPage(props?: ScanPageProps): string;
  /** Scanning on a list: the host's search bar becomes this one status while the reader is on. 'waiting' until it connects. */
  scanBar(props?: { state?: 'scanning' | 'waiting'; title?: string; text?: string; device?: string; stop?: { action: string; label?: string } }): string;
  /** Lights the rows in scan.fresh until their time is up and brings scan.last into view. */
  scanArrive(root: ParentNode, scan: ScanState, options?: { highlight?: (tag: string) => boolean }): void;
  /** Measures the scan list before a render, for scanGlide after it. */
  scanPlaces(root: ParentNode): Map<string, number>;
  scanGlide(root: ParentNode, before: Map<string, number>): void;
}
