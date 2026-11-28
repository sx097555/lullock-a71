// The three deterministic screenshot scenes behind ?shot=start|play|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by the same gentle autopilot a calm player would
// use, so the frame is what a short session really looks like and the same
// seed always gives the same frame.
import { CONFIG } from './config.js';
import { STEP } from './world.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 60;
const END_SECONDS = 150;

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { auto: true, autoSpeed: 0.05 });
    }
    return 'title';
  }
  const target = name === 'end' ? state.pieces.length : Math.ceil(state.pieces.length * 0.6);
  const cap = (name === 'end' ? END_SECONDS : PLAY_SECONDS) / STEP;
  let steps = 0;
  while (state.settledCount < target && steps < cap) {
    world.step(STEP, { auto: true, autoSpeed: 0.45 });
    steps += 1;
  }
  if (name === 'end') {
    // Breathe to the middle of the second breath's inhale.
    const toMidSecondInhale = CONFIG.inhaleSeconds + CONFIG.exhaleSeconds + CONFIG.inhaleSeconds / 2;
    for (let index = 0; index < toMidSecondInhale / STEP; index += 1) {
      world.step(STEP, { auto: false });
    }
    return 'breathe';
  }
  return 'play';
}
