// The puzzle itself: six petals around a slow-turning mandala, each starting turned away
// from home. The player drags a petal round until it settles; each settled petal dims the
// scene a step and quiets the pad. When the last one settles, the session closes on a
// short breathing cue and then a quiet good night. There is no score, no timer, no fail.
import {
  BREATHS,
  BREATH_IN,
  BREATH_OUT,
  PETALS,
  PETAL_COUNT,
  RING_DRIFT,
  SETTLE_EASE,
  SETTLE_TOLERANCE,
  START_OFFSET_MAX,
  START_OFFSET_MIN,
  SWAY_AMPLITUDE,
  SWAY_SPEED,
} from './config.js';
import { range } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHING = 'breathing';
export const PHASE_NIGHT = 'night';

/** A fresh session, petals scattered by the seeded random. */
export function createWorld(random) {
  const state = {
    phase: PHASE_TITLE,
    time: 0,
    ringAngle: 0,
    petals: [],
    selected: 0,
    placed: 0,
    breathTime: 0,
    breathsDone: 0,
    /** The petal that just settled, for the renderer's soft flash; -1 when none. */
    justSettled: -1,
    justSettledAge: 0,
  };

  function reset() {
    state.phase = PHASE_TITLE;
    state.time = 0;
    state.ringAngle = 0;
    state.petals = PETALS.map((petal, index) => {
      const direction = random() < 0.5 ? -1 : 1;
      return {
        index,
        motif: petal.motif,
        color: petal.color,
        note: petal.note,
        /** Home angle of the wedge's centre, around the mandala. */
        home: (index / PETAL_COUNT) * Math.PI * 2,
        /** How far the petal is turned from home; 0 is settled. */
        offset: direction * range(random, START_OFFSET_MIN, START_OFFSET_MAX),
        swayPhase: random() * Math.PI * 2,
        settled: false,
        /** 0..1 while the petal eases into home after settling. */
        settleEase: 0,
      };
    });
    state.selected = 0;
    state.placed = 0;
    state.breathTime = 0;
    state.breathsDone = 0;
    state.justSettled = -1;
    state.justSettledAge = 0;
  }

  reset();

  /** How dim the scene is, 0 at the start and 1 when the last petal settles. */
  function dim() {
    return state.placed / PETAL_COUNT;
  }

  /** The angle a petal is drawn at, including the ring drift and its idle sway. */
  function drawnAngle(petal) {
    const sway = petal.settled ? 0 : Math.sin(state.time * SWAY_SPEED + petal.swayPhase) * SWAY_AMPLITUDE;
    return state.ringAngle + petal.home + petal.offset + sway;
  }

  /** Turn the selected petal by `delta` radians; returns the petal if it just settled. */
  function turnSelected(delta) {
    const petal = state.petals[state.selected];
    if (petal === undefined || petal.settled) return null;
    petal.offset += delta;
    // Keep the offset wrapped so dragging round and round never runs away.
    if (petal.offset > Math.PI) petal.offset -= Math.PI * 2;
    if (petal.offset < -Math.PI) petal.offset += Math.PI * 2;
    if (Math.abs(petal.offset) <= SETTLE_TOLERANCE) return settle(petal);
    return null;
  }

  /** Nudge the selected petal toward home by a small step; same return as turnSelected. */
  function nudgeSelected(delta) {
    const petal = state.petals[state.selected];
    if (petal === undefined || petal.settled) return null;
    const next = petal.offset + delta;
    if (Math.abs(next) <= SETTLE_TOLERANCE) {
      petal.offset = 0;
      return settle(petal);
    }
    petal.offset = next;
    return null;
  }

  function settle(petal) {
    petal.offset = 0;
    petal.settled = true;
    petal.settleEase = 0;
    state.placed += 1;
    state.justSettled = petal.index;
    state.justSettledAge = 0;
    // Hand the player the next unsettled petal.
    const next = state.petals.find((candidate) => !candidate.settled);
    if (next !== undefined) state.selected = next.index;
    return petal;
  }

  /** Pick the petal whose wedge holds the pointer angle (already relative to the ring). */
  function selectAt(angle) {
    let best = null;
    let bestDistance = Infinity;
    for (const petal of state.petals) {
      if (petal.settled) continue;
      let distance = Math.abs(angle - (petal.home + petal.offset));
      if (distance > Math.PI) distance = Math.PI * 2 - distance;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = petal;
      }
    }
    if (best !== null) state.selected = best.index;
    return best;
  }

  function begin() {
    if (state.phase === PHASE_TITLE) state.phase = PHASE_PLAY;
  }

  function beginBreathing() {
    state.phase = PHASE_BREATHING;
    state.breathTime = 0;
    state.breathsDone = 0;
  }

  function replay() {
    reset();
    state.phase = PHASE_PLAY;
  }

  /** Advance the world one fixed step. Returns the petal that settled on this step, if any. */
  function step(dt) {
    state.time += dt;
    state.ringAngle += RING_DRIFT * dt;
    if (state.justSettled >= 0) {
      state.justSettledAge += dt;
      if (state.justSettledAge > 1.2) state.justSettled = -1;
    }
    for (const petal of state.petals) {
      if (petal.settled && petal.settleEase < 1) {
        petal.settleEase = Math.min(1, petal.settleEase + dt * SETTLE_EASE);
      }
    }
    if (state.phase === PHASE_PLAY && state.placed === PETAL_COUNT) {
      beginBreathing();
    }
    if (state.phase === PHASE_BREATHING) {
      state.breathTime += dt;
      const cycle = BREATH_IN + BREATH_OUT;
      state.breathsDone = Math.floor(state.breathTime / cycle);
      if (state.breathsDone >= BREATHS) {
        state.phase = PHASE_NIGHT;
        state.breathTime = 0;
      }
    }
    return null;
  }

  /** Stage a screenshot scene: settle the first `count` petals and choose a phase. */
  function stage(count, phase, breathTime = 0) {
    for (let index = 0; index < count && index < PETAL_COUNT; index += 1) {
      const petal = state.petals[index];
      petal.offset = 0;
      petal.settled = true;
      petal.settleEase = 1;
    }
    state.placed = count;
    state.phase = phase;
    state.breathTime = breathTime;
    state.breathsDone = Math.floor(breathTime / (BREATH_IN + BREATH_OUT));
    const next = state.petals.find((candidate) => !candidate.settled);
    state.selected = next === undefined ? 0 : next.index;
  }

  return {
    state,
    reset,
    dim,
    drawnAngle,
    turnSelected,
    nudgeSelected,
    selectAt,
    begin,
    beginBreathing,
    replay,
    step,
    stage,
  };
}
