// Everything the eye sees: the night sky, the ring of pieces, the dimming and
// the closing breathing cue. One draw call paints a whole frame; nothing here
// reads the network, and every colour comes from config.js.
import { CONFIG } from './config.js';
import { breathPhase, wrapAngle } from './world.js';

const TAU = Math.PI * 2;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const mix = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

function rgba(hex, alpha) {
  const c = hexToRgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}

/** One puzzle piece, drawn at the origin facing up; the caller rotates it to face out of the ring. */
function drawPieceShape(ctx, size, settled, time, index) {
  const pal = CONFIG.palette;
  const fill = settled ? pal.settled : pal.piece;
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineWidth = size * 0.09;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size;
  const kind = CONFIG.mechanism;
  if (kind === 'cloud') {
    // A puff of overlapping circles.
    ctx.beginPath();
    ctx.arc(-s * 0.45, s * 0.1, s * 0.34, 0, TAU);
    ctx.arc(0, -s * 0.22, s * 0.42, 0, TAU);
    ctx.arc(s * 0.45, s * 0.1, s * 0.34, 0, TAU);
    ctx.arc(0, s * 0.16, s * 0.38, 0, TAU);
    ctx.fill();
  } else if (kind === 'drop') {
    // A teardrop, point up.
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.62);
    ctx.bezierCurveTo(s * 0.5, -s * 0.05, s * 0.42, s * 0.5, 0, s * 0.5);
    ctx.bezierCurveTo(-s * 0.42, s * 0.5, -s * 0.5, -s * 0.05, 0, -s * 0.62);
    ctx.fill();
    ctx.fillStyle = rgba('#ffffff', 0.35);
    ctx.beginPath();
    ctx.arc(-s * 0.14, -s * 0.05, s * 0.1, 0, TAU);
    ctx.fill();
  } else if (kind === 'shadow') {
    // A soft blob with its darker shadow offset down-right, quilt-square style.
    ctx.fillStyle = rgba('#000000', 0.35);
    ctx.beginPath();
    ctx.ellipse(s * 0.14, s * 0.2, s * 0.52, s * 0.4, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.52, s * 0.4, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = rgba(pal.accent, 0.7);
    ctx.lineWidth = size * 0.05;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.52, s * 0.4, 0, 0, TAU);
    ctx.stroke();
  } else if (kind === 'dial') {
    // An annular dial segment with a droplet notch on its outer edge.
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.58, -0.5, 0.5);
    ctx.arc(0, 0, s * 0.3, 0.5, -0.5, true);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.bezierCurveTo(s * 0.22, -s * 0.55, s * 0.18, -s * 0.3, 0, -s * 0.3);
    ctx.bezierCurveTo(-s * 0.18, -s * 0.3, -s * 0.22, -s * 0.55, 0, -s * 0.85);
    ctx.fill();
  } else if (kind === 'petal') {
    // Two overlapping petals opening around the moon.
    ctx.beginPath();
    ctx.ellipse(-s * 0.18, -s * 0.1, s * 0.3, s * 0.5, -0.5, 0, TAU);
    ctx.ellipse(s * 0.18, -s * 0.1, s * 0.3, s * 0.5, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba(pal.accent, 0.85);
    ctx.beginPath();
    ctx.arc(0, s * 0.05, s * 0.14, 0, TAU);
    ctx.fill();
  } else if (kind === 'ripple') {
    // Three concentric ripple arcs on still water.
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, s * (0.22 + i * 0.18), -0.4, Math.PI + 0.4);
      ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.12, 0, TAU);
    ctx.fill();
  } else if (kind === 'star') {
    // A five-point star, slightly soft.
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? s * 0.58 : s * 0.26;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'puddle') {
    // A flat puddle ring, seen from above at a low angle.
    ctx.save();
    ctx.scale(1, 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.55, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.32, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.2, s * 0.09, 0, 0, TAU);
    ctx.fill();
  } else if (kind === 'lantern') {
    // A small paper lantern with caps and a tassel.
    ctx.beginPath();
    ctx.roundRect(-s * 0.34, -s * 0.42, s * 0.68, s * 0.84, s * 0.28);
    ctx.fill();
    ctx.fillStyle = rgba('#000000', 0.45);
    ctx.fillRect(-s * 0.18, -s * 0.52, s * 0.36, s * 0.1);
    ctx.fillRect(-s * 0.18, s * 0.42, s * 0.36, s * 0.1);
    ctx.strokeStyle = rgba(pal.accent, 0.9);
    ctx.lineWidth = size * 0.05;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.52);
    ctx.lineTo(0, s * 0.78);
    ctx.stroke();
  } else {
    // Mist wisp: two slow S-curves.
    for (let i = 0; i < 2; i += 1) {
      const off = (i - 0.5) * s * 0.3;
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, s * 0.3 + off * 0.4);
      ctx.bezierCurveTo(-s * 0.2, -s * 0.4, s * 0.2, s * 0.5, s * 0.5, -s * 0.3 + off * 0.4);
      ctx.stroke();
    }
  }
  if (settled) {
    // A settled piece wears a thin halo of the accent colour.
    ctx.strokeStyle = rgba(pal.accent, 0.9);
    ctx.lineWidth = size * 0.06;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.78, 0, TAU);
    ctx.stroke();
  }
}

/** Paint one frame. `screen` is title | play | breathe | done. */
export function draw(ctx, world, screen, width, height) {
  const state = world.state;
  const pal = CONFIG.palette;
  const dim = state.dim;
  const cx = width / 2;
  const cy = height / 2 - 8;
  const ringR = Math.min(width, height) * 0.32;

  // Night sky, deepening as pieces settle.
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, lerpColor(pal.skyTop, '#05060f', dim * 0.7));
  sky.addColorStop(1, lerpColor(pal.skyBottom, '#02030a', dim * 0.7));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Stars, twinkling gently, fading a little as the night deepens.
  for (let i = 0; i < state.stars.length; i += 1) {
    const star = state.stars[i];
    const alpha = (0.25 + 0.55 * Math.abs(Math.sin(state.time * star.tw + i))) * (1 - dim * 0.5);
    ctx.fillStyle = rgba('#ffffff', alpha);
    ctx.beginPath();
    ctx.arc(star.x * width, star.y * height, star.r, 0, TAU);
    ctx.fill();
  }

  // The sleepy moon, top right.
  const moonX = width * 0.84;
  const moonY = height * 0.2;
  const glow = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 70);
  glow.addColorStop(0, rgba(pal.moon, 0.35 * (1 - dim * 0.4)));
  glow.addColorStop(1, rgba(pal.moon, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(moonX - 70, moonY - 70, 140, 140);
  ctx.fillStyle = pal.moon;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 24, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rgba(pal.skyBottom, 0.5);
  ctx.beginPath();
  ctx.arc(moonX - 6, moonY - 4, 5, 0, TAU);
  ctx.arc(moonX + 8, moonY + 7, 3.5, 0, TAU);
  ctx.fill();

  // Slow clouds drifting across the sky.
  ctx.fillStyle = rgba('#ffffff', 0.05);
  for (const cloud of state.clouds) {
    const x = cloud.x * width;
    const y = cloud.y * height;
    const s = 60 * cloud.s;
    ctx.beginPath();
    ctx.ellipse(x, y, s, s * 0.32, 0, 0, TAU);
    ctx.ellipse(x + s * 0.7, y + 4, s * 0.7, s * 0.26, 0, 0, TAU);
    ctx.fill();
  }

  // Rain, falling slower and fainter as the session quiets.
  ctx.strokeStyle = rgba(pal.rain, 0.28 * (1 - dim * 0.6));
  ctx.lineWidth = 1;
  for (const drop of state.rain) {
    const x = drop.x * width;
    const y = drop.y * height;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + drop.slant * width * 4, y + drop.len * height);
    ctx.stroke();
  }

  // The ring guide and the faint home ticks each piece belongs to.
  ctx.strokeStyle = rgba('#ffffff', 0.1);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, TAU);
  ctx.stroke();
  for (const piece of state.pieces) {
    const hx = cx + Math.cos(piece.home) * ringR;
    const hy = cy + Math.sin(piece.home) * ringR;
    ctx.fillStyle = rgba(pal.accent, piece.settled ? 0.0 : 0.35);
    ctx.beginPath();
    ctx.arc(hx, hy, 3, 0, TAU);
    ctx.fill();
  }

  // The pieces themselves, facing out of the ring.
  const pieceSize = ringR * 0.30;
  for (let i = 0; i < state.pieces.length; i += 1) {
    const piece = state.pieces[i];
    const x = cx + Math.cos(piece.angle) * ringR;
    const y = cy + Math.sin(piece.angle) * ringR;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(piece.angle + Math.PI / 2);
    const bob = piece.settled ? 0 : Math.sin(state.time * 0.8 + i * 1.3) * 0.06;
    ctx.globalAlpha = piece.settled ? 1 : 0.88 + bob;
    drawPieceShape(ctx, pieceSize, piece.settled, state.time, i);
    ctx.restore();
    if (screen === 'play' && i === state.selected && !piece.settled) {
      ctx.strokeStyle = rgba(pal.accent, 0.65);
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, pieceSize * 0.95, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Centre: a small sleeping crescent and the settled dots.
  ctx.fillStyle = rgba(pal.accent, 0.9);
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, TAU);
  ctx.fill();
  ctx.fillStyle = lerpColor(pal.skyBottom, '#02030a', dim * 0.7);
  ctx.beginPath();
  ctx.arc(cx + 5, cy - 3, 10, 0, TAU);
  ctx.fill();
  for (let i = 0; i < state.pieces.length; i += 1) {
    const dx = (i - (state.pieces.length - 1) / 2) * 16;
    ctx.fillStyle = state.pieces[i].settled ? pal.accent : rgba('#ffffff', 0.25);
    ctx.beginPath();
    ctx.arc(cx + dx, cy + 34, 3.5, 0, TAU);
    ctx.fill();
  }

  // The dimming veil: the whole scene darkens as the puzzle settles.
  if (dim > 0) {
    ctx.fillStyle = `rgba(2,3,10,${(dim * 0.45).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Words: kept low-contrast and unhurried, never a score or a timer.
  ctx.textAlign = 'center';
  ctx.fillStyle = rgba(pal.text, 0.92);
  if (screen === 'title') {
    ctx.font = `300 ${Math.round(height * 0.085)}px Georgia, serif`;
    ctx.fillText(CONFIG.title, cx, height * 0.16);
    ctx.font = `300 ${Math.round(height * 0.038)}px Georgia, serif`;
    ctx.fillStyle = rgba(pal.text, 0.75);
    ctx.fillText('a slow rotating puzzle for the end of the day', cx, height * 0.16 + 34);
    ctx.font = `${Math.round(height * 0.032)}px Georgia, serif`;
    ctx.fillStyle = rgba(pal.text, 0.85);
    ctx.fillText('drag a piece around the ring until it finds its home · arrow keys turn it, too', cx, height * 0.86);
    ctx.fillText('click or press Enter to begin', cx, height * 0.86 + 28);
  } else if (screen === 'play') {
    ctx.font = `${Math.round(height * 0.032)}px Georgia, serif`;
    ctx.fillStyle = rgba(pal.text, 0.8);
    if (state.settledCount === 0) {
      ctx.fillText('turn a piece slowly home — there is no hurry here', cx, height * 0.9);
    } else if (state.settledCount < state.pieces.length) {
      ctx.fillText('that one is home · the night grows darker and quieter', cx, height * 0.9);
    }
  } else if (screen === 'breathe') {
    const phase = breathPhase(state);
    const radius = phase.kind === 'in'
      ? 42 + 52 * (0.5 - 0.5 * Math.cos(Math.PI * phase.t))
      : 94 - 52 * (0.5 - 0.5 * Math.cos(Math.PI * phase.t));
    ctx.strokeStyle = rgba(pal.accent, 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = rgba(pal.accent, 0.12);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.fill();
    ctx.font = `300 ${Math.round(height * 0.075)}px Georgia, serif`;
    ctx.fillStyle = rgba(pal.text, 0.95);
    ctx.fillText(phase.kind === 'in' ? 'breathe in…' : 'breathe out…', cx, cy - radius - 26);
    ctx.font = `${Math.round(height * 0.032)}px Georgia, serif`;
    ctx.fillStyle = rgba(pal.text, 0.75);
    ctx.fillText(`breath ${phase.breath + 1} of ${CONFIG.breaths}`, cx, height * 0.9);
  } else if (screen === 'done') {
    ctx.font = `300 ${Math.round(height * 0.09)}px Georgia, serif`;
    ctx.fillStyle = rgba(pal.text, 0.95);
    ctx.fillText('Sleep well.', cx, height * 0.44);
    ctx.font = `${Math.round(height * 0.034)}px Georgia, serif`;
    ctx.fillStyle = rgba(pal.text, 0.75);
    ctx.fillText('Lullock — see you tomorrow night', cx, height * 0.44 + 38);
    ctx.fillText('click to drift again', cx, height * 0.88);
  }
}
