// Pointer and keyboard input: drag a piece around the ring, or turn the
// selected piece with the arrow keys. Everything is slow on purpose: a drag
// moves the piece exactly as far as the hand moves, no faster.
import { wrapAngle } from './world.js';

function angleOf(cx, cy, x, y) {
  return Math.atan2(y - cy, x - cx);
}

export function createInput(canvas, world, onBegin, getScreen, onRestart) {
  const pending = { rotate: 0 };
  let dragging = false;
  let lastAngle = 0;

  function centre() {
    return { x: canvas.width / 2, y: canvas.height / 2 + 6 };
  }

  function ringRadius() {
    return Math.min(canvas.width, canvas.height) * 0.30;
  }

  function pickPiece(x, y) {
    const c = centre();
    const r = ringRadius();
    const a = angleOf(c.x, c.y, x, y);
    const dist = Math.hypot(x - c.x, y - c.y);
    const state = world.state;
    let best = -1;
    let bestScore = Infinity;
    for (let i = 0; i < state.pieces.length; i += 1) {
      const piece = state.pieces[i];
      if (piece.settled) continue;
      const da = Math.abs(wrapAngle(piece.angle - a));
      const dr = Math.abs(dist - r);
      const score = da * 2 + dr / r;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    }
    if (best >= 0 && bestScore < 1.2) {
      state.selected = best;
      return true;
    }
    return false;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const screen = getScreen();
    if (screen === 'title') {
      onBegin();
      return;
    }
    if (screen === 'done') {
      onRestart();
      return;
    }
    if (screen !== 'play') return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (pickPiece(x, y)) {
      const c = centre();
      dragging = true;
      lastAngle = angleOf(c.x, c.y, x, y);
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || getScreen() !== 'play') return;
    const rect = canvas.getBoundingClientRect();
    const c = centre();
    const a = angleOf(c.x, c.y, event.clientX - rect.left, event.clientY - rect.top);
    pending.rotate += wrapAngle(a - lastAngle);
    lastAngle = a;
  });

  canvas.addEventListener('pointerup', () => {
    dragging = false;
  });

  window.addEventListener('keydown', (event) => {
    const screen = getScreen();
    if (screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      onBegin();
      return;
    }
    if (screen === 'done' && (event.key === 'Enter' || event.key === ' ')) {
      onRestart();
      return;
    }
    if (screen !== 'play') return;
    if (event.key === 'ArrowLeft') {
      pending.rotate -= 0.035;
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      pending.rotate += 0.035;
      event.preventDefault();
    } else if (event.key === 'Tab') {
      const state = world.state;
      for (let step = 1; step <= state.pieces.length; step += 1) {
        const next = (state.selected + step) % state.pieces.length;
        if (!state.pieces[next].settled) {
          state.selected = next;
          break;
        }
      }
      event.preventDefault();
    }
  });

  return {
    /** Radians the player asked the selected piece to turn since the last frame. */
    consumeRotate() {
      const value = pending.rotate;
      pending.rotate = 0;
      return value;
    },
  };
}
