// PYRA — the lava giant, its Caldera Eye, and the front's drift. The
// giant dominates the upper-left of every map frame; THE CALDERA EYE
// is a huge burning caldera eye on its bands — a literal eye, never a
// dot (≥120 px wide at 1280). The Eye's eruptions ARE the clock: the
// front eats the main road one world per day, and the vent feeds it.
// PYRA's glow direction is legible: every moon shows a lit face toward
// PYRA and a shadow face away; COOLHARBOR sits in the lee. No DOM
// here: render.js draws what this file places.
import { WORLDS } from './belt.js';
import { frontWorld } from './state.js';

// The lava giant: upper-left, dominating the frame. Molten
// red-orange-gold bands on deep violet-black space — a planet in
// space, never a landscape, never an ocean, never a desert field.
export const PYRA = { x: 300, y: 195, r: 150 };

// THE CALDERA EYE: a burning caldera eye on the giant's bands. rx 80 →
// 160 px wide at 1280. White-hot core, molten gold ring, ember rim.
export const EYE = { x: 335, y: 185, rx: 80, ry: 48 };

// Where the front sits on the map, by state: the world it is eating.
// The wash is drawn over that world, and the label names it. On the
// DAY 0 arrival the front is at COOLHARBOR's edge, stopped in the lee.
export function frontTarget(st) {
  if (st.won && !st.sealed && st.days === 0) return { ...WORLDS.COOLHARBOR, edge: true };
  return WORLDS[frontWorld(st)] || WORLDS.SCORIA;
}
