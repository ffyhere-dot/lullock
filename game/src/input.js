// Mouse, touch and keyboard input for Lullock. Dragging anywhere on the mandala turns the
// selected petal; a short click on a petal chooses it instead. Arrow keys turn the selected
// petal gently, Tab or the up/down arrows choose another petal, Space begins, R replays.
import { KEY_NUDGE } from './config.js';

export const ACTION_BEGIN = 1;
export const ACTION_REPLAY = 2;
export const ACTION_MUTE = 4;
export const ACTION_NEXT_PETAL = 8;

export function createInput(canvas, layout) {
  let actions = 0;
  let dragging = false;
  let moved = 0;
  let lastAngle = 0;
  /** Radians the selected petal should turn, gathered from the pointer this frame. */
  let turnDelta = 0;
  /** Radians the keys asked for, gathered this frame. */
  let keyDelta = 0;

  function angleAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const { cx, cy } = layout(rect.width, rect.height);
    return Math.atan2(clientY - rect.top - cy, clientX - rect.left - cx);
  }

  function angleDifference(next, previous) {
    let delta = next - previous;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    return delta;
  }

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    moved = 0;
    lastAngle = angleAt(event.clientX, event.clientY);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = angleAt(event.clientX, event.clientY);
    const delta = angleDifference(angle, lastAngle);
    lastAngle = angle;
    moved += Math.abs(delta);
    turnDelta += delta;
  });

  function endPointer(event) {
    if (!dragging) return;
    dragging = false;
    if (moved < 0.08) {
      // A tap, not a drag: choose the petal under the pointer.
      const angle = angleAt(event.clientX, event.clientY);
      canvas.dispatchEvent(new CustomEvent('lullock-tap', { detail: { angle } }));
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === 'ArrowLeft') {
      keyDelta -= KEY_NUDGE;
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      keyDelta += KEY_NUDGE;
      event.preventDefault();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'Tab') {
      actions |= ACTION_NEXT_PETAL;
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      actions |= ACTION_REPLAY;
    } else if (event.key === 'm' || event.key === 'M') {
      actions |= ACTION_MUTE;
    }
  });

  /** Take this frame's gathered input, clearing it. */
  function take() {
    const taken = { actions, turnDelta, keyDelta };
    actions = 0;
    turnDelta = 0;
    keyDelta = 0;
    return taken;
  }

  return { take };
}
