// All sound is synthesized live with WebAudio: filtered rain noise, a soft
// pad and a short chime when a piece settles. Nothing is loaded from a file,
// and the volume follows the dimming: the quieter the scene, the quieter the
// sound. It only starts after a gesture, and never in a screenshot.
export function createSound() {
  let ctx = null;
  let rainGain = null;
  let padGain = null;
  let started = false;

  function buildNoiseBuffer() {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  }

  function ensure() {
    if (ctx) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      const noise = ctx.createBufferSource();
      noise.buffer = buildNoiseBuffer();
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0.3;
      noise.connect(filter);
      filter.connect(rainGain);
      rainGain.connect(master);
      noise.start();
      padGain = ctx.createGain();
      padGain.gain.value = 0.05;
      padGain.connect(master);
      for (const freq of [220, 277.18, 329.63]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const gain = ctx.createGain();
        gain.gain.value = 0.33;
        osc.connect(gain);
        gain.connect(padGain);
        osc.start();
      }
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  return {
    start() {
      if (started) return;
      if (!ensure()) return;
      started = true;
      try {
        if (ctx.state === 'suspended') void ctx.resume();
      } catch {
        // Audio stays off; the game plays silently.
      }
    },
    /** dim 0..1: rain and pad both fade as the scene darkens. */
    setProgress(dim) {
      if (!ctx || !rainGain || !padGain) return;
      try {
        rainGain.gain.value = 0.3 * (1 - dim * 0.85) + 0.01;
        padGain.gain.value = 0.05 * (1 - dim * 0.5) + 0.01;
      } catch {
        // Ignore: a closed context simply stays quiet.
      }
    },
    /** A soft chime when a piece finds its home. */
    chime() {
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 523.25;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.5);
      } catch {
        // Silence is acceptable.
      }
    },
  };
}
