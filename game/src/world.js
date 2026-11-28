// The puzzle's state and its slow rules: pieces turn around a ring, settle
// into their home slots, and as they settle the world dims and quiets; when
// every piece is home the session closes on a breathing cue. No score, no
// timer, no fail state: settling is the whole game.
import { CONFIG } from './config.js';
import { createRandom, range } from './random.js';

export const STEP = 1 / 60;
export const EVENT_SETTLED = 1;
export const EVENT_ALL_SETTLED = 2;

const TAU = Math.PI * 2;

/** An angle wrapped into [-PI, PI]. */
export function wrapAngle(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

/** Breathing phase for the closing cue: which breath, in or out, and how far through it. */
export function breathPhase(state) {
  const cycle = CONFIG.inhaleSeconds + CONFIG.exhaleSeconds;
  const breath = Math.min(CONFIG.breaths - 1, Math.floor(state.breatheTime / cycle));
  const inCycle = state.breatheTime - breath * cycle;
  if (inCycle < CONFIG.inhaleSeconds) return { breath, kind: 'in', t: inCycle / CONFIG.inhaleSeconds };
  return { breath, kind: 'out', t: (inCycle - CONFIG.inhaleSeconds) / CONFIG.exhaleSeconds };
}

function freshState(seed) {
  const random = createRandom(seed);
  const n = CONFIG.pieces;
  // Home slots are evenly spaced; each piece starts away from home, at a
  // shuffled distance, so the ring is a puzzle and not a solved picture.
  const offsets = [];
  for (let i = 0; i < n; i += 1) {
    const slot = i / n;
    offsets.push(0.55 + slot * (TAU / n - 1.1) + range(random, -0.15, 0.15));
  }
  // Shuffle the offsets so neighbouring pieces do not start in order.
  for (let i = offsets.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = offsets[i];
    offsets[i] = offsets[j];
    offsets[j] = tmp;
  }
  const pieces = [];
  for (let i = 0; i < n; i += 1) {
    pieces.push({
      home: (i / n) * TAU,
      angle: wrapAngle((i / n) * TAU + offsets[i]),
      settled: false,
    });
  }
  const rain = [];
  for (let i = 0; i < CONFIG.rainCount; i += 1) {
    rain.push({
      x: random(), y: random(), speed: range(random, 0.05, 0.16),
      slant: range(random, -0.01, 0.01), len: range(random, 0.012, 0.03),
    });
  }
  const stars = [];
  for (let i = 0; i < CONFIG.starCount; i += 1) {
    stars.push({ x: random(), y: random() * 0.62, r: range(random, 0.6, 1.8), tw: range(random, 0.4, 1.4) });
  }
  const clouds = [];
  for (let i = 0; i < 3; i += 1) {
    clouds.push({ x: random(), y: range(random, 0.08, 0.3), s: range(random, 0.5, 1.1), speed: range(random, 0.002, 0.006) });
  }
  return {
    time: 0,
    pieces,
    selected: 0,
    settledCount: 0,
    progress: 0,
    dim: 0,
    phase: 'play',
    breatheTime: 0,
    rain,
    stars,
    clouds,
    seed,
  };
}

export function createWorld(seed) {
  const state = freshState(seed);
  return {
    state,
    reset() {
      Object.assign(state, freshState(seed));
    },
    step(dt, input) {
      state.time += dt;
      let events = 0;
      if (state.phase === 'play') {
        if (input && input.auto) {
          // Autopilot for the screenshot scenes: every unsettled piece turns
          // home at a gentle pace, the way a calm player would.
          for (const piece of state.pieces) {
            if (piece.settled) continue;
            const d = wrapAngle(piece.home - piece.angle);
            piece.angle += Math.sign(d) * Math.min(Math.abs(d), input.autoSpeed * dt);
          }
        } else if (input && input.rotate) {
          const piece = state.pieces[state.selected];
          if (piece && !piece.settled) piece.angle += input.rotate;
        }
        // Unsettled pieces drift almost imperceptibly, like clouds: the scene
        // is alive even when the player pauses to look at it.
        for (let i = 0; i < state.pieces.length; i += 1) {
          const piece = state.pieces[i];
          if (!piece.settled) piece.angle += Math.sin(state.time * 0.25 + i * 1.7) * CONFIG.drift * dt;
        }
        for (const piece of state.pieces) {
          if (!piece.settled && Math.abs(wrapAngle(piece.home - piece.angle)) < CONFIG.snap) {
            piece.settled = true;
            piece.angle = piece.home;
            state.settledCount += 1;
            events |= EVENT_SETTLED;
          }
        }
        state.progress = state.settledCount / state.pieces.length;
        state.dim = state.progress;
        if (state.settledCount === state.pieces.length) {
          state.phase = 'breathe';
          state.breatheTime = 0;
          events |= EVENT_ALL_SETTLED;
        }
      } else if (state.phase === 'breathe') {
        state.breatheTime += dt;
        if (state.breatheTime >= CONFIG.breaths * (CONFIG.inhaleSeconds + CONFIG.exhaleSeconds)) {
          state.phase = 'done';
        }
      }
      for (const drop of state.rain) {
        drop.y += drop.speed * dt;
        drop.x += drop.slant * dt;
        if (drop.y > 1.05) {
          drop.y = -0.05;
          drop.x = (drop.x + 0.37) % 1;
        }
      }
      for (const cloud of state.clouds) {
        cloud.x += cloud.speed * dt;
        if (cloud.x > 1.2) cloud.x = -0.2;
      }
      return events;
    },
  };
}
