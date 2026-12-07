// THE BELT — the seven worlds of the PYRA belt, the detached
// cluster, the pressure vent, and the priced arcs between them. One
// source of truth for every world's place on the map, so the cover, the
// scan, the dive inset and the arrival all agree. The vent is drawn on
// the map field, NEVER overlapping PYRA's disk. No DOM here:
// render.js draws what this file places.
import { LEGS, legCost } from './state.js';

// The seven worlds + the lost one. SCORIA is already swallowed — the
// front took it before the run. PUMICE + TEPHRA are the detached
// cluster: unreachable until the VENT opens L5, stranded forever if
// the vent is SEALED. Each moon carries a distinct volcanic signature,
// named on the map: CINDER's glowing rift, SLAG's sulfur vents,
// BASALT's black glass flows, OBSIDIAN's lava-lake eye, PUMICE's pale
// rafts, TEPHRA's glass-city, COOLHARBOR's blue-green harbor.
export const WORLDS = {
  CINDER:     { x: 140, y: 520, r: 30, label: 'CINDER', sub: 'START', fill: '#b8a89a', ring: '#8a7a6a', sig: 'rift' },
  SLAG:       { x: 340, y: 470, r: 32, label: 'SLAG', sub: 'SCAN HERE', fill: '#e8c832', ring: '#a8891a', sig: 'sulfur' },
  BASALT:     { x: 530, y: 490, r: 32, label: 'BASALT', sub: 'DIVE HERE', fill: '#3a3a46', ring: '#6a6a7a', sig: 'glass' },
  OBSIDIAN:   { x: 740, y: 530, r: 30, label: 'OBSIDIAN', sub: 'THE LAVA-LAKE EYE', fill: '#1c1c26', ring: '#4a4a5a', sig: 'lake' },
  COOLHARBOR: { x: 1020, y: 380, r: 46, label: 'COOLHARBOR', sub: 'THE HARBOR WORLD', fill: '#35b48a', ring: '#1f7a5c', sig: 'harbor' },
  PUMICE:     { x: 960, y: 170, r: 30, label: 'PUMICE', sub: 'PALE RAFTS', fill: '#e8ddc8', ring: '#b8a888', sig: 'rafts' },
  TEPHRA:     { x: 1100, y: 170, r: 32, label: 'TEPHRA', sub: 'THE GLASS-CITY', fill: '#ffb347', ring: '#d88a2a', sig: 'city' },
  SCORIA:     { x: 560, y: 260, r: 24, label: 'SCORIA', sub: 'SWALLOWED', fill: '#6d6a72', ring: '#4a4750', sig: 'dead' },
};

export function world(name) { return WORLDS[name]; }

// THE VENT at BASALT: the fork. On the map field — never overlapping
// PYRA's disk (disk: center 300,195 r 150; the vent is 315 px away).
export const VENT = { x: 530, y: 395, r: 36, label: 'THE VENT', sub: 'THE FORK' };

// The three contracts, as tags at the worlds — never a panel, never a
// ledger. Each tag sits at its world from shot 1.
export const CONTRACTS = {
  RESCUE:  { world: 'TEPHRA', lines: ['RESCUE NIA SOLBERG', 'BY DAY 1 — SHE JOINS'] },
  OBSIDIAN_RUN: { world: 'BASALT', lines: ['THE OBSIDIAN RUN — L7 11→9'] },
  ASH_CHART: { world: 'PUMICE', lines: ['THE ASH CHART — L6 6→4'] },
};

// SCORIA's dead leg: struck through from shot 1 — the front took it
// before the run, and no leg is priced there.
export const STRUCK_ARC = { from: 'SCORIA', to: 'CINDER', c: [350, 400] };

// Each leg's arc: a quadratic curve from world to world, with its price
// printed on the arc itself. L5 is dashed until the VENT opens it.
export const ARCS = [
  { id: 'L1', from: 'CINDER', to: 'SLAG', c: [240, 500] },
  { id: 'L2', from: 'SLAG', to: 'BASALT', c: [435, 445] },
  { id: 'L3', from: 'BASALT', to: 'OBSIDIAN', c: [635, 505] },
  { id: 'L4', from: 'OBSIDIAN', to: 'COOLHARBOR', c: [900, 480] },
  { id: 'L5', from: 'BASALT', to: 'PUMICE', c: [760, 330], ventOnly: true },
  { id: 'L6', from: 'PUMICE', to: 'TEPHRA', c: [1030, 130] },
  { id: 'L7', from: 'TEPHRA', to: 'COOLHARBOR', c: [1120, 280] },
];

// Midpoint of a quadratic bezier: where the price sits on the arc.
export function arcMid(arc) {
  const a = WORLDS[arc.from], b = WORLDS[arc.to], c = arc.c;
  return { x: 0.25 * a.x + 0.5 * c[0] + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c[1] + 0.25 * b.y };
}

// The price the arc shows on the map: the live cost, or the repriced
// one after the scan / the ash chart / the obsidian run.
export function arcPrice(arc, st) {
  const leg = LEGS.find((l) => l.id === arc.id);
  const cost = legCost(leg, st);
  return { cost, base: leg.base, repriced: cost !== leg.base };
}

// Which legs the ship has already flown (solid bright) vs still to fly.
export function arcFlown(arc, st) {
  const leg = LEGS.find((l) => l.id === arc.id);
  return leg.n <= st.leg;
}

// Is this arc locked on the map: L5 before the VENT (dashed, greyed),
// L6/L7 while the cluster is unreachable (they hang off the closed L5),
// L3/L4 after the VENT (the front took OBSIDIAN — struck through).
export function arcLocked(arc, st) {
  if (arc.ventOnly && !st.vented) return true;
  if ((arc.id === 'L6' || arc.id === 'L7') && !st.vented) return true;
  return false;
}
export function arcDead(arc, st) {
  if ((arc.id === 'L3' || arc.id === 'L4') && st.vented) return true;
  return false;
}

// Where a world sits: the cluster lights up once vented; PUMICE +
// TEPHRA grey out and are marked STRANDED once the vent is SEALED.
// OBSIDIAN goes dark once the vent feeds the front (DAY 2 onward).
export function worldPos(name, st) {
  const w = WORLDS[name];
  const cluster = name === 'PUMICE' || name === 'TEPHRA';
  if (cluster && st.sealed) return { ...w, stranded: true };
  if (cluster && !st.vented) return { ...w, unreachable: true };
  if (cluster && st.vented) return { ...w, lit: true };
  if (name === 'TEPHRA' && st.rescued) return { ...w, rescued: true };
  if (name === 'OBSIDIAN' && st.vented && st.days <= 2) return { ...w, swallowed: true };
  return { ...w };
}
