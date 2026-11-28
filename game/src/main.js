// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, the breathing cue, and good night.
//
// ?seed=N fixes the dealt puzzle. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { CONFIG } from './config.js';
import { createWorld, EVENT_ALL_SETTLED, EVENT_SETTLED, STEP } from './world.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const sound = createSound();
let screen = 'title';

function setStatus(text) {
  status.textContent = text;
}

function begin() {
  if (screen !== 'title') return;
  screen = 'play';
  sound.start();
  setStatus(`${CONFIG.title}: the puzzle has begun. Turn each piece slowly home.`);
}

function restart() {
  world.reset();
  screen = 'title';
  setStatus(`${CONFIG.title}: a slow rotating puzzle for the end of the day.`);
}

const input = createInput(canvas, world, begin, () => screen, restart);

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();
setStatus(`${CONFIG.title}: a slow rotating puzzle for the end of the day.`);

if (shot) {
  screen = stageShot(shot, world);
  const ctx = canvas.getContext('2d');
  draw(ctx, world, screen, canvas.width, canvas.height);
  draw(ctx, world, screen, canvas.width, canvas.height);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      const events = world.step(STEP, { rotate: screen === 'play' ? input.consumeRotate() : 0 });
      if (events & EVENT_SETTLED) sound.chime();
      if (events & EVENT_ALL_SETTLED) {
        screen = 'breathe';
        setStatus('Every piece is home. Breathe in, breathe out, and sleep well.');
      }
      if (world.state.phase === 'done' && screen !== 'done') {
        screen = 'done';
        setStatus('Sleep well.');
      }
      acc -= STEP;
    }
    sound.setProgress(world.state.dim);
    const ctx = canvas.getContext('2d');
    draw(ctx, world, screen, canvas.width, canvas.height);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
