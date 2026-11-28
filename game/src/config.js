// One entry's tuning: its look, its puzzle and its breathing. The engine in
// world.js / render.js reads only this file for what makes this game its own.
export const CONFIG = {
  title: "Cloudring Lullaby",
  mechanism: "cloud",
  pieces: 6,
  inhaleSeconds: 4,
  exhaleSeconds: 6,
  breaths: 3,
  snap: 0.06,
  drift: 0.02,
  rainCount: 40,
  starCount: 46,
  soundKind: "pad",
  palette: {
    skyTop: "#33305a",
    skyBottom: "#17142e",
    piece: "#b9a8e6",
    settled: "#e8dcff",
    accent: "#f4e3c2",
    moon: "#f7ead0",
    rain: "#a8b8e8",
    text: "#e8e4f7",
  },
};
