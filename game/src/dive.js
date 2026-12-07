// THE CALDERA DIVE — the second mode: inside the caldera wall. SV
// PYRE hangs in the caldera in motion, heat shimmer and magma spray
// around her, a big HEAT gauge, MAGMA ticking up, the verbs TRIM /
// VENT / SHELTER on frame. The dive is a different game state, not a
// panel: a different view, its own HUD, different verbs, different
// stakes — the MAGMA harvested here is the fork's ammo. One clear job:
// the geometry of the dive view, so the dive shot and live dive play
// draw the same wall.
import { ERUPTION_NAMES } from './state.js';

// The dive frame: the caldera wall fills the frame; the ship hangs
// center-left in the heat; the HEAT gauge dominates the right; the
// inset map sits top-right and shows the VENT happening.
export const DIVE = {
  wallX0: 60, wallY0: 150, wallX1: 780, wallY1: 600,
  ship: { x: 400, y: 380 },
  // magma spray: fixed, deterministic, in motion by slope
  streaks: [
    { x: 120, y: 200, len: 180, a: 0.28 }, { x: 220, y: 320, len: 220, a: 0.28 },
    { x: 90, y: 460, len: 160, a: 0.28 }, { x: 320, y: 180, len: 200, a: 0.28 },
    { x: 480, y: 300, len: 240, a: 0.28 }, { x: 180, y: 540, len: 190, a: 0.28 },
    { x: 560, y: 200, len: 170, a: 0.28 }, { x: 620, y: 480, len: 210, a: 0.28 },
    { x: 380, y: 540, len: 150, a: 0.28 }, { x: 680, y: 320, len: 190, a: 0.28 },
  ],
  // magma bursts: fixed jagged polylines, white-hot cores
  bursts: [
    [[140, 170], [175, 240], [155, 300], [195, 380]],
    [[620, 160], [590, 230], [625, 290], [585, 360]],
    [[380, 560], [410, 500], [385, 450], [420, 400]],
  ],
  // the trim ladder: three passes through the wall, down the right side
  ladder: [
    { n: 1, x: 1120, y: 250, r: 38 },
    { n: 2, x: 1120, y: 360, r: 38 },
    { n: 3, x: 1120, y: 470, r: 38 },
  ],
};

// The big HEAT gauge: a ring gauge on the right of the dive view.
export const HEAT_GAUGE = { x: 950, y: 340, r: 78 };

// The dive ladder table, printed on the dive frame: the yield and cost
// at each eruption step, +2 Kito always.
export const DIVE_LADDER = [
  'DORMANT   +2 MAGMA / −1 HULL',
  'RUMBLE    +4 MAGMA / −2 HULL',
  'ERUPTION  +6 MAGMA / −3 HULL',
  'CATACLYSM +8 MAGMA / −4 HULL',
  '+2 KITO ALWAYS',
];

// The dive's own HUD line: heat, magma, hull — the map's strip stays
// on top, but the dive's gauges dominate the frame.
export function heatLabel(e) { return `HEAT ${e} ${ERUPTION_NAMES[e]}`; }
