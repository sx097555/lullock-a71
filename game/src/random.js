// A tiny seeded random source, so one seed always deals the same puzzle.
// mulberry32: small, fast, and deterministic across browsers.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from `random`. */
export function range(random, min, max) {
  return min + random() * (max - min);
}
