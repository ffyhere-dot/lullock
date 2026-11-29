// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The session moves between four screens:
// title, play, the breathing cue and good night.
//
// ?seed=N fixes the petal scatter. ?shot=start|play|dim|breathe (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio, breathPhase } from './audio.js';
import { createWorld, PHASE_BREATHING, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { createRenderer } from './render.js';
import { ACTION_BEGIN, ACTION_MUTE, ACTION_NEXT_PETAL, ACTION_REPLAY, createInput } from './input.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
renderer.setStars(seed);

const input = createInput(canvas, (width, height) => renderer.layout(width, height));

/** The screen-reader line, kept in step with the session. */
function announce(message) {
  status.textContent = message;
}

/** A tap chooses the petal under the pointer (angles are relative to the turning ring). */
canvas.addEventListener('lullock-tap', (event) => {
  const angle = event.detail.angle - world.state.ringAngle;
  if (world.state.phase === PHASE_PLAY) {
    const petal = world.selectAt(angle);
    if (petal !== null) announce(`Petal ${petal.index + 1} chosen. Drag to turn it into place.`);
  } else if (world.state.phase === PHASE_TITLE) {
    beginSession();
  } else if (world.state.phase === PHASE_NIGHT) {
    replaySession();
  }
});

function beginSession() {
  if (world.state.phase !== PHASE_TITLE) return;
  audio.start();
  world.begin();
  announce('Playing. Drag a petal round until it settles.');
}

function replaySession() {
  world.replay();
  audio.setDim(0);
  announce('Playing again. Drag a petal round until it settles.');
}

/** One settled petal: its chime, and the pad quiets a step as the scene dims. */
function onSettled(petal) {
  audio.chime(petal.note);
  audio.setDim(world.dim());
  announce(
    world.state.placed === 6
      ? 'The mandala is whole. Breathe with the circle.'
      : `${world.state.placed} of 6 petals settled.`,
  );
}

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  let announcedBreath = '';
  let lastPhase = PHASE_TITLE;

  function handleInput() {
    const { actions, turnDelta, keyDelta } = input.take();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (world.state.phase === PHASE_TITLE && actions & ACTION_BEGIN) beginSession();
    else if (world.state.phase === PHASE_NIGHT && (actions & (ACTION_BEGIN | ACTION_REPLAY))) replaySession();
    else if (world.state.phase === PHASE_PLAY && actions & ACTION_NEXT_PETAL) {
      const next = world.state.petals.find((petal) => !petal.settled && petal.index !== world.state.selected);
      if (next !== undefined) {
        world.state.selected = next.index;
        announce(`Petal ${next.index + 1} chosen.`);
      }
    }
    if (world.state.phase === PHASE_PLAY && (turnDelta !== 0 || keyDelta !== 0)) {
      const settled = world.turnSelected(turnDelta) ?? world.nudgeSelected(keyDelta);
      if (settled !== null) onSettled(settled);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleInput();
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    if (world.state.phase === PHASE_NIGHT && lastPhase !== PHASE_NIGHT) {
      announce('Good night. The mandala is whole. Press R or click to play again.');
    }
    lastPhase = world.state.phase;
    if (world.state.phase === PHASE_BREATHING) {
      const { phase, inhaling } = breathPhase(world.state.breathTime);
      audio.setBreath(phase, inhaling);
      const label = inhaling ? 'breathe in' : 'breathe out';
      if (label !== announcedBreath) {
        announcedBreath = label;
        announce(`${label}. Breath ${world.state.breathsDone + 1} of 3.`);
      }
    } else if (announcedBreath !== '') {
      announcedBreath = '';
      audio.stopBreath();
    }
    renderer.draw(world);
  }

  // Leaving the tab quiets the pad rather than letting it play unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.setDim(1);
    else audio.setDim(world.dim());
  });

  announce('Lullock. A bedtime puzzle. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
