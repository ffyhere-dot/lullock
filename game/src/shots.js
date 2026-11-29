// The screenshot scenes behind ?shot=start|play|dim|breathe. Each one stages the real
// session at a different point — the bright opening, two petals settled, five settled and
// dimmed, and the closing breathing cue — then lets the world idle a few seconds so the
// stars twinkle and the mandala drifts, exactly as a player would see it.
import { BREATH_IN, STEP } from './config.js';
import { PHASE_BREATHING, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';

const IDLE_SECONDS = 4;

/** Stage `world` for the named scene and return the phase to draw. */
export function stageShot(name, world) {
  if (name === 'play') {
    world.stage(2, PHASE_PLAY);
  } else if (name === 'dim') {
    world.stage(5, PHASE_PLAY);
  } else if (name === 'breathe') {
    // All six petals settled, mid-way through the first slow inhale.
    world.stage(6, PHASE_BREATHING, BREATH_IN / 2);
  } else {
    // start: the title screen, freshly scattered petals.
    world.stage(0, PHASE_TITLE);
  }
  for (let index = 0; index < IDLE_SECONDS / STEP; index += 1) world.step(STEP);
  // The breathing scene must stay in its first inhale for the shot.
  if (name === 'breathe') world.state.breathTime = BREATH_IN / 2;
  return { phase: world.state.phase };
}

export { PHASE_BREATHING, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE };
