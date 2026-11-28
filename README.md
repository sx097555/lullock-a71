# Cloudring Lullaby — Lullock

Turn a ring of sleepy clouds home, one slow drag at a time, until the sky goes dark and quiet.

A slow rotating puzzle for the end of the day: turn each piece around the
ring until it finds its home. As pieces settle, the scene gradually dims and
the rain and pad sound gradually quiet. When every piece is home, the session
closes on a short breathing cue — 4 seconds in, 6 seconds
out, three slow breaths — and then good night. There is no score, no timer,
no fail state and no fast action.

## How to open it

Serve `game/` with any static HTTP server and open `index.html` in desktop
Chrome, for example:

```sh
cd game
python3 -m http.server 8080
```

then open http://localhost:8080 — no install, no network.

## How to play

- **Drag** a piece around the ring until it settles into its home slot.
- **Arrow keys** turn the selected piece slowly; **Tab** picks another piece.
- **Enter** begins; click again after "Sleep well." to drift once more.

Sound is synthesized live with WebAudio (rain noise, a soft pad, a chime when
a piece settles) and fades as the scene dims. It starts on your first click.

Entered in the make.fun bounty
[Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).
