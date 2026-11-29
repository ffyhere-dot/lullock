// The sound of Lullock, made only with WebAudio oscillators: a soft two-note pad that
// slowly quiets as the session dims, a gentle chime when a petal settles, and a low swell
// that follows the breathing cue. Nothing is loaded from a file. Audio starts only after
// the player begins, because browsers require a gesture, and M mutes it.
import { BREATH_IN, BREATH_OUT, PAD_GAIN_END, PAD_GAIN_START } from './config.js';

/** Create the sound engine; it stays silent until start() is called from a gesture. */
export function createAudio() {
  let context = null;
  let master = null;
  let padGain = null;
  let breathGain = null;
  let muted = false;
  let dim = 0;

  function ensureContext() {
    if (context !== null) return true;
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return false;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(context.destination);

    // The pad: two low sine tones a fifth apart, through a slow breathing gain.
    padGain = context.createGain();
    padGain.gain.value = PAD_GAIN_START;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    padGain.connect(filter);
    filter.connect(master);
    for (const frequency of [110, 164.81]) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      osc.connect(padGain);
      osc.start();
    }
    const lfo = context.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.07;
    const lfoGain = context.createGain();
    lfoGain.gain.value = PAD_GAIN_START * 0.25;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    lfo.start();

    // The breath swell: a low sine whose gain the breathing cue drives.
    breathGain = context.createGain();
    breathGain.gain.value = 0;
    const breathOsc = context.createOscillator();
    breathOsc.type = 'sine';
    breathOsc.frequency.value = 220;
    breathOsc.connect(breathGain);
    breathGain.connect(master);
    breathOsc.start();
    return true;
  }

  /** Begin the pad. Call from a click or key press. */
  function start() {
    if (!ensureContext()) return;
    if (context.state === 'suspended') void context.resume();
  }

  /** The scene's dim, 0 at the start of a session and 1 at its end: quiets the pad. */
  function setDim(value) {
    dim = Math.max(0, Math.min(1, value));
    if (padGain === null || context === null) return;
    const target = PAD_GAIN_START + (PAD_GAIN_END - PAD_GAIN_START) * dim;
    padGain.gain.setTargetAtTime(target, context.currentTime, 1.5);
  }

  /** One soft chime, the note given in Hz, fading over a few seconds. */
  function chime(frequency) {
    if (context === null || muted) return;
    const now = context.currentTime;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3);
    gain.connect(master);
    for (const [partial, level] of [[1, 1], [2, 0.35], [3, 0.12]]) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency * partial;
      const partialGain = context.createGain();
      partialGain.gain.value = level;
      osc.connect(partialGain);
      partialGain.connect(gain);
      osc.start(now);
      osc.stop(now + 3.1);
    }
  }

  /**
   * Drive the breath swell: `phase` is 0..1 through one breath, and `inhaling` says
   * which half it is in. Called every frame while the breathing cue runs.
   */
  function setBreath(phase, inhaling) {
    if (breathGain === null || context === null || muted) return;
    const swell = inhaling ? phase : 1 - phase;
    breathGain.gain.setTargetAtTime(0.05 + 0.06 * swell, context.currentTime, 0.4);
  }

  function stopBreath() {
    if (breathGain === null || context === null) return;
    breathGain.gain.setTargetAtTime(0, context.currentTime, 0.8);
  }

  function toggleMute() {
    muted = !muted;
    if (master !== null && context !== null) {
      master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.1);
    }
    return muted;
  }

  return { start, setDim, chime, setBreath, stopBreath, toggleMute, isMuted: () => muted };
}

/** Seconds into a breath and whether it is the inhale half, for a given breath time. */
export function breathPhase(time) {
  const cycle = BREATH_IN + BREATH_OUT;
  const inCycle = time % cycle;
  if (inCycle < BREATH_IN) return { phase: inCycle / BREATH_IN, inhaling: true };
  return { phase: (inCycle - BREATH_IN) / BREATH_OUT, inhaling: false };
}
