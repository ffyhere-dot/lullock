// Lullock's tuning: one slow puzzle, six petals, no score, no timer, no fail state.
// Angles are radians; times are seconds. Everything here is chosen to stay unhurried.
export const STEP = 1 / 60;

/** How many petals the mandala has. */
export const PETAL_COUNT = 6;
/** A petal settles when its offset from home is within this angle. */
export const SETTLE_TOLERANCE = 0.07;
/** How far a petal starts from home, in either direction (radians). */
export const START_OFFSET_MIN = 0.5;
export const START_OFFSET_MAX = 1.2;
/** The whole mandala drifts round this slowly, radians per second. */
export const RING_DRIFT = 0.012;
/** Idle sway of an unsettled petal, radians of amplitude. */
export const SWAY_AMPLITUDE = 0.02;
export const SWAY_SPEED = 0.35;
/** Arrow keys turn the selected petal this far per press, radians. */
export const KEY_NUDGE = 0.05;
/** How quickly a settling petal eases into home, per second. */
export const SETTLE_EASE = 6;

/** Breathing cue: seconds in, seconds out, and how many breaths close a session. */
export const BREATH_IN = 4;
export const BREATH_OUT = 6;
export const BREATHS = 3;

/** One petal each: its motif, its soft colour and its chime note (Hz) on settling. */
export const PETALS = [
  { motif: 'star', color: '#c9b8e0', note: 523.25 },
  { motif: 'moon', color: '#a8c4d6', note: 587.33 },
  { motif: 'leaf', color: '#a9c6a4', note: 659.25 },
  { motif: 'wave', color: '#9fb8c9', note: 783.99 },
  { motif: 'feather', color: '#d9c2a8', note: 880.0 },
  { motif: 'spiral', color: '#d6a8b8', note: 1046.5 },
];

/** Sky at the start of a session (brightest) and at its end (darkest). */
export const SKY_TOP_START = [52, 58, 92];
export const SKY_BOTTOM_START = [30, 36, 64];
export const SKY_TOP_END = [13, 16, 32];
export const SKY_BOTTOM_END = [8, 10, 22];

/** Ambient pad loudness at the start and at the end of a session. */
export const PAD_GAIN_START = 0.32;
export const PAD_GAIN_END = 0.1;
