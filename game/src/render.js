// THE CALDERA ROAD — canvas renderer. One 1280x720 frame per shot,
// drawn from the reconciled state in state.js, so the four screenshots
// agree. Molten red-orange-gold + obsidian black + white-hot on deep
// violet-black space — bright and legible, a place in one frame, not a
// chart. No panel, no table, no ledger anywhere: the 8 systems live in
// the thin top strip, the costs live ON the arcs, the vent/seal prices
// live at the vent, contracts are tags at the worlds, the log is bare
// lines on the map, and the pinch is printed on the hull.
import { WORLDS, VENT, CONTRACTS, ARCS, STRUCK_ARC, arcMid, arcPrice, arcFlown, arcLocked, arcDead, worldPos } from './belt.js';
import { PYRA, EYE, frontTarget } from './pyra.js';
import { DIVE, HEAT_GAUGE, DIVE_LADDER, heatLabel } from './dive.js';
import { LEGS, legCost, pinchLine, frontLabel, eruptionName } from './state.js';

export const W = 1280, H = 720;
const FONT = '"ui-monospace", Menlo, Consolas, monospace';
const SERIF = 'Georgia, "Times New Roman", serif';
const ICE = '#fff3e0', GOLD = '#ffcf7a', EMBER = '#ff7a2a', MAGMA = '#ff9d3c', PALE = '#ffb08a';
const CREAM = '#ffe8c8';

// Deterministic stars: the same sky every run.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const stars = (() => {
  const rnd = mulberry32(20261207);
  const out = [];
  for (let i = 0; i < 220; i++) out.push({ x: rnd() * W, y: 50 + rnd() * (H - 50), r: rnd() * 1.5 + 0.4, a: 0.25 + rnd() * 0.6 });
  return out;
})();

function text(ctx, s, x, y, size = 13, color = ICE, bold = false, align = 'left', font = FONT) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function shadowText(ctx, s, x, y, size, color, bold, align, font) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,4,16,0.9)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1;
  text(ctx, s, x, y, size, color, bold, align, font);
  ctx.restore();
}
function wrapLines(ctx, s, maxW, size) {
  ctx.font = `${size}px ${FONT}`;
  const words = s.split(' '); const out = []; let line = '';
  for (const wd of words) {
    const t = line ? line + ' ' + wd : wd;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = wd; }
    else line = t;
  }
  if (line) out.push(line);
  return out;
}
function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
}

function bg(ctx, deep = false) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (deep) { g.addColorStop(0, '#1c0a24'); g.addColorStop(0.6, '#120718'); g.addColorStop(1, '#07030d'); }
  else { g.addColorStop(0, '#1e0e33'); g.addColorStop(0.55, '#150a26'); g.addColorStop(1, '#080412'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (!deep) {
    for (const [x, y, r, c] of [[1080, 620, 300, 'rgba(255,122,42,0.06)'], [620, 120, 260, 'rgba(255,207,122,0.05)'], [200, 560, 240, 'rgba(255,157,60,0.05)']]) {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  for (const s of stars) {
    ctx.globalAlpha = s.a; ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

// The thin top strip: all 8 systems, values changing across shots.
function hudStrip(ctx, st) {
  ctx.fillStyle = 'rgba(14,7,26,0.94)'; ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(255,122,42,0.6)'; ctx.fillRect(0, 46, W, 1);
  text(ctx, 'CAPT. SABLE OKAFOR · SV PYRE', 16, 29, 12, '#d8b8f0', true);
  const figs = `FUEL ${st.fuel}/${st.fuelMax} · MAGMA ${st.magma}/${st.magmaMax} · CREW ${st.crew}/${st.crewMax} · HULL ${st.hull}% · DAYS ${st.days} · WORLDS ${st.worlds}/${st.worldsMax} · ERUPTION ${st.eruption} ${eruptionName(st.eruption)} · SITES ${st.sites}/${st.sitesMax}`;
  text(ctx, figs, W - 16, 29, 11, GOLD, true, 'right');
}

function titleBlock(ctx) {
  const g = ctx.createLinearGradient(700, 60, 1264, 60);
  g.addColorStop(0, '#ff9d3c'); g.addColorStop(1, '#ff7a2a');
  ctx.fillStyle = g;
  ctx.font = '700 46px ' + SERIF; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('THE CALDERA ROAD', 1264, 104);
  text(ctx, 'THE EYE OF PYRA', 1264, 130, 15, '#d8b8f0', true, 'right');
}

// The frame label sits top-center-left, clear of the giant (upper-left)
// and the title (upper-right).
function frameLabel(ctx, s) {
  ctx.font = `700 13px ${FONT}`;
  const w = ctx.measureText(s).width + 20;
  pill(ctx, 480, 68, w, 24, 'rgba(14,9,26,0.85)');
  ctx.strokeStyle = 'rgba(255,157,60,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(480, 68, w, 24, 8); ctx.stroke();
  text(ctx, s, 490, 85, 13, ICE, true);
}

// PYRA: the lava giant, upper-left, dominating the frame, with THE
// CALDERA EYE — a huge burning caldera eye — on its bands.
function drawPyra(ctx) {
  const { x, y, r } = PYRA;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
  glow.addColorStop(0, 'rgba(255,122,42,0.45)');
  glow.addColorStop(0.5, 'rgba(255,157,60,0.14)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  // the molten body: clipped horizontal bands, ember / gold / rust
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const bands = [
    [0.00, 0.10, '#ffdf9e'], [0.10, 0.18, '#ffb347'], [0.18, 0.30, '#e86a2a'],
    [0.30, 0.38, '#8a2a12'], [0.38, 0.50, '#ff9d3c'], [0.50, 0.62, '#ffd88a'],
    [0.62, 0.72, '#c94a1e'], [0.72, 0.84, '#ffb347'], [0.84, 1.00, '#e86a2a'],
  ];
  for (const [a, b, c] of bands) {
    ctx.fillStyle = c;
    ctx.fillRect(x - r, y - r + a * 2 * r, r * 2, (b - a) * 2 * r + 1);
  }
  // band turbulence: wavy seams
  ctx.strokeStyle = 'rgba(90,30,10,0.4)'; ctx.lineWidth = 1.5;
  for (const fy of [0.18, 0.38, 0.62, 0.84]) {
    ctx.beginPath();
    for (let px = -r; px <= r; px += 12) {
      const py = y - r + fy * 2 * r + Math.sin(px * 0.05 + fy * 20) * 4;
      if (px === -r) ctx.moveTo(x + px, py); else ctx.lineTo(x + px, py);
    }
    ctx.stroke();
  }
  // shading: lit upper-left, dark lower-right limb
  const shade = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
  shade.addColorStop(0, 'rgba(255,255,255,0.3)');
  shade.addColorStop(0.6, 'rgba(255,255,255,0.02)');
  shade.addColorStop(1, 'rgba(10,4,16,0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,207,122,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  // THE CALDERA EYE: a huge burning caldera eye — a literal eye,
  // 160 px wide at 1280, impossible to miss at thumbnail.
  const e = EYE;
  const eg = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, e.rx * 1.5);
  eg.addColorStop(0, 'rgba(255,90,20,0.55)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = eg; ctx.fillRect(e.x - e.rx * 1.5, e.y - e.ry * 1.8, e.rx * 3, e.ry * 3.6);
  ctx.fillStyle = '#8a2a12';
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e86a2a';
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx * 0.72, e.ry * 0.68, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd88a';
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx * 0.42, e.ry * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8e8';
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx * 0.16, e.ry * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2); ctx.stroke();
  shadowText(ctx, 'PYRA', x, y + r + 26, 13, ICE, true, 'center');
  text(ctx, 'THE LAVA GIANT', x, y + r + 41, 9, '#d8b8f0', false, 'center');
  shadowText(ctx, 'THE CALDERA EYE', e.x, e.y + e.ry + 22, 11, MAGMA, true, 'center');
}

// One world: a BIG bright disc with a bold fill and a distinct
// volcanic signature, never a dark dot. The lit face is toward PYRA;
// the shadow face is away. Unreachable cluster worlds are dimmed and
// dashed; stranded ones are greyed and struck; a lit cluster glows
// gold; a swallowed world is dark and struck.
function drawWorld(ctx, name, st, big = false) {
  const pos = worldPos(name, st);
  const w = WORLDS[name];
  const x = pos.x, y = pos.y, r = big ? w.r + 32 : w.r;
  const stranded = !!pos.stranded, unreachable = !!pos.unreachable, lit = !!pos.lit;
  const swallowed = !!pos.swallowed || name === 'SCORIA';
  ctx.save();
  if (unreachable) ctx.globalAlpha = 0.5;
  if (stranded || swallowed) ctx.globalAlpha = 0.55;
  const hg = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
  hg.addColorStop(0, lit ? 'rgba(255,207,122,0.4)' : name === 'TEPHRA' ? 'rgba(255,179,71,0.35)' : name === 'COOLHARBOR' ? 'rgba(53,180,138,0.3)' : 'rgba(255,157,60,0.16)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg; ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  // lit face toward PYRA, shadow face away
  const dx = PYRA.x - x, dy = PYRA.y - y;
  const dl = Math.hypot(dx, dy) || 1;
  const lx = dx / dl, ly = dy / dl;
  const g = ctx.createRadialGradient(x + lx * r * 0.35, y + ly * r * 0.35, r * 0.1, x, y, r);
  if (stranded || swallowed) { g.addColorStop(0, '#6d6a72'); g.addColorStop(1, '#3a3742'); }
  else {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, w.fill); g.addColorStop(1, w.ring);
  }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = stranded || swallowed ? 'rgba(139,140,152,0.7)' : lit ? GOLD : w.ring;
  ctx.lineWidth = lit ? 3 : 2;
  if (unreachable) ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  if (!stranded && !swallowed) drawSignature(ctx, name, x, y, r, st, pos);
  if (stranded || swallowed) {
    ctx.strokeStyle = 'rgba(255,243,224,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - r - 8, y + r + 6); ctx.lineTo(x + r + 8, y - r - 6); ctx.stroke();
  }
  ctx.restore();
  const labelColor = stranded || swallowed ? '#8b8a98' : unreachable ? '#9a8a9a' : lit ? GOLD : ICE;
  const ly2 = y + r + 18;
  shadowText(ctx, w.label, x, ly2, 13, labelColor, true, 'center');
  let sub = w.sub;
  if (stranded) sub = 'STRANDED FOREVER';
  else if (swallowed) sub = 'SWALLOWED';
  else if (unreachable && name === 'PUMICE') sub = 'NO WAY THROUGH';
  else if (pos.rescued) sub = 'NIA CAME ABOARD';
  text(ctx, sub, x, ly2 + 13, 9, stranded || swallowed ? EMBER : unreachable ? '#9a8a9a' : '#d8a86a', false, 'center');
}

// Each moon's distinct volcanic signature, drawn on the disc.
function drawSignature(ctx, name, x, y, r, st, pos) {
  if (name === 'CINDER') {
    // a glowing rift across the ash-grey disc
    ctx.strokeStyle = '#ff7a2a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.shadowColor = EMBER; ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y + r * 0.2);
    ctx.lineTo(x - r * 0.2, y - r * 0.1); ctx.lineTo(x + r * 0.3, y + r * 0.25); ctx.lineTo(x + r * 0.7, y - r * 0.15);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (name === 'SLAG') {
    // sulfur vents: yellow-white fumarole dots
    ctx.fillStyle = '#fff3a0';
    for (const [fx, fy, fr] of [[-0.4, -0.3, 3], [0.2, -0.45, 2.5], [0.45, 0.1, 3], [-0.1, 0.35, 2.5], [0.3, 0.4, 2]]) {
      ctx.beginPath(); ctx.arc(x + fx * r, y + fy * r, fr, 0, Math.PI * 2); ctx.fill();
    }
  } else if (name === 'BASALT') {
    // black glass flows: bright orange veins on the dark disc
    ctx.strokeStyle = 'rgba(255,122,42,0.95)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.shadowColor = EMBER; ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y - r * 0.4); ctx.lineTo(x - r * 0.1, y); ctx.lineTo(x + r * 0.5, y - r * 0.3);
    ctx.moveTo(x - r * 0.5, y + r * 0.4); ctx.lineTo(x, y + r * 0.1); ctx.lineTo(x + r * 0.6, y + r * 0.45);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (name === 'OBSIDIAN') {
    // a lava-lake eye: an orange disc with a dark pupil — a face in miniature
    ctx.fillStyle = '#ff7a2a';
    ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd88a';
    ctx.beginPath(); ctx.arc(x, y, r * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1c26';
    ctx.beginPath(); ctx.arc(x, y, r * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (name === 'PUMICE') {
    // pale pumice rafts: light patches on the pale disc
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [fx, fy, fr] of [[-0.35, -0.2, 5], [0.25, -0.4, 4], [0.4, 0.25, 5], [-0.15, 0.35, 4]]) {
      ctx.beginPath(); ctx.arc(x + fx * r, y + fy * r, fr, 0, Math.PI * 2); ctx.fill();
    }
  } else if (name === 'TEPHRA') {
    // the glass-city: gold firefly-light spilling from a ringed
    // harbor-city with streets — a place, not a color note
    ctx.fillStyle = '#fff3d0';
    for (const [fx, fy, fr] of [[-0.4, -0.3, 2.5], [0.2, -0.45, 2], [0.45, 0.1, 2.5], [-0.1, 0.35, 2], [0.3, 0.4, 1.8], [0, -0.1, 2.2]]) {
      ctx.beginPath(); ctx.arc(x + fx * r, y + fy * r, fr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,243,208,0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - r * 0.5, y); ctx.lineTo(x + r * 0.5, y - r * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.5); ctx.lineTo(x + r * 0.1, y + r * 0.5); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.35, -0.15, 0, Math.PI * 2); ctx.stroke();
  } else if (name === 'COOLHARBOR') {
    // the blue-green harbor world in PYRA's lee: gold harbor lights
    ctx.fillStyle = '#ffe8a8';
    for (const [fx, fy, fr] of [[-0.3, 0.3, 2.5], [0.1, 0.45, 2], [0.4, 0.2, 2.5], [-0.45, -0.1, 2]]) {
      ctx.beginPath(); ctx.arc(x + fx * r, y + fy * r, fr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,232,168,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r * 0.3, 0.1, 0, Math.PI * 2); ctx.stroke();
  }
}

// THE VENT at BASALT — the fork. BOTH prices printed at the vent, plus
// the cluster-road sum. An opened vent glows and L5 stands open; a
// sealed vent is a cold dead ring and the cluster is stranded.
function drawVent(ctx, st) {
  const v = VENT;
  if (!st.vented && !st.sealed) {
    ctx.save();
    const sg = ctx.createRadialGradient(v.x, v.y, 4, v.x, v.y, v.r * 2.4);
    sg.addColorStop(0, 'rgba(255,122,42,0.55)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.fillRect(v.x - v.r * 2.4, v.y - v.r * 2.4, v.r * 4.8, v.r * 4.8);
    ctx.strokeStyle = '#ff9d3c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd88a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(v.x, v.y, v.r * 0.7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath(); ctx.arc(v.x, v.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    shadowText(ctx, 'THE VENT', v.x, v.y - v.r - 10, 12, ICE, true, 'center');
    // BOTH prices, printed at the vent — the fork, priced on the map.
    shadowText(ctx, 'VENT 4 MAGMA — OPENS THE FAR SIDE', v.x - v.r - 12, v.y + 19, 11, GOLD, true, 'right');
    shadowText(ctx, 'SEAL 2 MAGMA — +8 FUEL, STRANDS THE FAR SIDE', v.x - v.r - 12, v.y + 37, 11, EMBER, true, 'right');
    shadowText(ctx, 'THE FAR SIDE: 10 + 12 + 8 + 6 + 11 = 47 — CLOSED UNTIL THE VENT', v.x - v.r - 12, v.y + 3, 10, '#d8b8f0', true, 'right');
  } else if (st.vented) {
    ctx.save();
    ctx.strokeStyle = 'rgba(127,224,138,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ff9d3c';
    ctx.beginPath(); ctx.arc(v.x, v.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    shadowText(ctx, 'THE VENT IS OPEN — L5 OPEN', v.x, v.y - v.r - 10, 11, '#7fe08a', true, 'center');
    shadowText(ctx, 'THE VENT FED THE FRONT — OBSIDIAN IS GONE', v.x - v.r - 12, v.y + 19, 10, EMBER, true, 'right');
  } else {
    ctx.save();
    ctx.strokeStyle = 'rgba(139,140,152,0.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#5d5348';
    ctx.beginPath(); ctx.arc(v.x, v.y, 5, 0, Math.PI * 2); ctx.fill();
    shadowText(ctx, 'THE VENT IS SEALED COLD', v.x, v.y - v.r - 10, 11, EMBER, true, 'center');
    shadowText(ctx, 'PUMICE + TEPHRA STRANDED FOREVER', v.x - v.r - 12, v.y + 19, 10, EMBER, true, 'right');
  }
}

// The three contracts, as tags at the worlds.
function drawContracts(ctx, st) {
  // RESCUE NIA SOLBERG — right of TEPHRA, clear of the title block
  const t = WORLDS.TEPHRA;
  shadowText(ctx, 'RESCUE NIA SOLBERG', t.x + t.r + 10, t.y - 4, 10, GOLD, true, 'left');
  shadowText(ctx, 'BY DAY 1 — SHE JOINS', t.x + t.r + 10, t.y + 12, 10, '#d8b8f0', false, 'left');
  // THE OBSIDIAN RUN — under BASALT's label
  const b = WORLDS.BASALT;
  shadowText(ctx, 'THE OBSIDIAN RUN — L7 11→9', b.x, b.y + b.r + 46, 10, GOLD, true, 'center');
  // THE ASH CHART — under PUMICE's label
  const p = WORLDS.PUMICE;
  shadowText(ctx, 'THE ASH CHART — L6 6→4', p.x, p.y + p.r + 46, 10, GOLD, true, 'center');
  // the cluster's closed message, between the two cluster worlds —
  // one line clear of the ash-chart tag above it
  if (!st.vented && !st.sealed) {
    shadowText(ctx, 'NO WAY THROUGH — VENT THE CALDERA', 1030, 264, 10, '#9a8a9a', true, 'center');
  }
}

// The priced arcs: costs live ON the arcs, never in a table. Flown legs
// burn bright; repriced legs show the new price; L5 is dashed until the
// VENT opens it; L6/L7 hang greyed while the cluster is unreachable;
// L3/L4 are struck through once the vent feeds the front and OBSIDIAN
// is gone.
function drawArcs(ctx, st) {
  for (const arc of ARCS) {
    const a = WORLDS[arc.from], b = WORLDS[arc.to];
    const { cost, base, repriced } = arcPrice(arc, st);
    const flown = arcFlown(arc, st);
    const locked = arcLocked(arc, st);
    const dead = arcDead(arc, st);
    ctx.save();
    ctx.lineCap = 'round';
    if (locked || dead) ctx.setLineDash([7, 7]);
    ctx.strokeStyle = dead ? 'rgba(139,140,152,0.5)' : locked ? 'rgba(139,140,152,0.55)' : flown ? 'rgba(255,243,224,0.95)' : 'rgba(255,207,122,0.75)';
    ctx.lineWidth = flown ? 3.5 : 2.5;
    if (flown) { ctx.shadowColor = 'rgba(255,157,60,0.7)'; ctx.shadowBlur = 8; }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(arc.c[0], arc.c[1], b.x, b.y);
    ctx.stroke();
    ctx.restore();
    if (dead) {
      const mid = arcMid(arc);
      ctx.strokeStyle = 'rgba(255,122,42,0.9)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(mid.x - 18, mid.y + 10); ctx.lineTo(mid.x + 18, mid.y - 10); ctx.stroke();
      continue;
    }
    if (locked) {
      const mid = arcMid(arc);
      if (arc.id === 'L5') shadowText(ctx, 'VENT THE CALDERA TO OPEN', mid.x, mid.y + 32, 10, '#9a8a9a', true, 'center');
      continue;
    }
    let mid = arcMid(arc);
    if (arc.id === 'L4') {
      const t = 0.25;
      mid = {
        x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * arc.c[0] + t * t * b.x,
        y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * arc.c[1] + t * t * b.y,
      };
    }
    const label = repriced ? `${base} → ${cost}` : `${cost}`;
    ctx.font = `700 13px ${FONT}`;
    const w = ctx.measureText(label).width + 16;
    pill(ctx, mid.x - w / 2, mid.y - 12, w, 22, 'rgba(14,9,26,0.88)');
    ctx.strokeStyle = repriced ? '#7fe08a' : 'rgba(255,207,122,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(mid.x - w / 2, mid.y - 12, w, 22, 8); ctx.stroke();
    text(ctx, label, mid.x, mid.y + 4, 13, repriced ? '#7fe08a' : ICE, true, 'center');
  }
  // SCORIA's dead leg, struck through from shot 1
  const fa = WORLDS[STRUCK_ARC.from], fb = WORLDS[STRUCK_ARC.to];
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(139,140,152,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(fa.x, fa.y);
  ctx.quadraticCurveTo(STRUCK_ARC.c[0], STRUCK_ARC.c[1], fb.x, fb.y);
  ctx.stroke();
  ctx.restore();
  const fm = { x: 0.25 * fa.x + 0.5 * STRUCK_ARC.c[0] + 0.25 * fb.x, y: 0.25 * fa.y + 0.5 * STRUCK_ARC.c[1] + 0.25 * fb.y };
  ctx.strokeStyle = 'rgba(255,122,42,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(fm.x - 18, fm.y + 10); ctx.lineTo(fm.x + 18, fm.y - 10); ctx.stroke();
}

// The front: a lava wash over the world it is eating, plus its label
// and the clock line. On the arrival the wash rings COOLHARBOR's edge
// — the front stops at the lee.
function drawFront(ctx, st) {
  const t = frontTarget(st);
  const fg = ctx.createRadialGradient(t.x, t.y, t.r * 0.4, t.x, t.y, t.r * 3.2);
  fg.addColorStop(0, 'rgba(255,90,20,0.42)');
  fg.addColorStop(0.6, 'rgba(255,122,42,0.16)');
  fg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fg; ctx.fillRect(t.x - t.r * 3.2, t.y - t.r * 3.2, t.r * 6.4, t.r * 6.4);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,122,42,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(t.x, t.y, t.r * 2.1, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  ctx.restore();
  shadowText(ctx, frontLabel(st), 640, 652, 12, '#ffb08a', true, 'center');
  text(ctx, `FRONT IN: DAY ${st.days}`, 640, 668, 10, '#d8a86a', true, 'center');
}

// SV PYRE: a survey-ship — swept wings, orange thrust plume, heat
// shimmer at the bow. The plume is what dives the caldera wall.
export function drawShip(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  // thrust plume: molten orange-white
  const pg = ctx.createLinearGradient(-34, 0, -64, 0);
  pg.addColorStop(0, 'rgba(255,207,122,0.95)'); pg.addColorStop(0.5, 'rgba(255,122,42,0.6)'); pg.addColorStop(1, 'rgba(255,122,42,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.moveTo(-32, -5); ctx.lineTo(-66, 0); ctx.lineTo(-32, 5); ctx.closePath(); ctx.fill();
  // heat shimmer
  ctx.strokeStyle = 'rgba(255,207,122,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-40, -12); ctx.lineTo(-58, -18); ctx.moveTo(-40, 12); ctx.lineTo(-58, 18); ctx.stroke();
  // swept wings
  ctx.fillStyle = '#ffd88a';
  ctx.beginPath();
  ctx.moveTo(-6, -4); ctx.lineTo(-30, -26); ctx.lineTo(-34, -20); ctx.lineTo(-14, 0);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 4); ctx.lineTo(-30, 26); ctx.lineTo(-34, 20); ctx.lineTo(-14, 0);
  ctx.closePath(); ctx.fill();
  // hull
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(18, -9); ctx.lineTo(-22, -9); ctx.lineTo(-32, -4); ctx.lineTo(-32, 4); ctx.lineTo(-22, 9); ctx.lineTo(18, 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = EMBER;
  ctx.fillRect(-14, -9, 26, 4);
  // heat probe at the bow
  ctx.strokeStyle = MAGMA; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(50, 0); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(52, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,157,60,0.8)';
  ctx.beginPath(); ctx.arc(52, 0, 6, 0, Math.PI * 2); ctx.fill();
  // windows
  ctx.fillStyle = '#150a26';
  ctx.beginPath(); ctx.arc(8, -3, 2.2, 0, Math.PI * 2); ctx.arc(-2, -3, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function logLines(ctx, st, x = 16, y = 588, maxLines = 4) {
  st.log.slice(0, maxLines).forEach((line, i) => {
    shadowText(ctx, line, x, y + i * 19, 12, i === 0 ? ICE : '#e8c8b0', i === 0, 'left');
  });
}

function pinch(ctx, st) {
  const lines = wrapLines(ctx, pinchLine(st), 1060, 13);
  lines.forEach((line, i) => {
    shadowText(ctx, line, W / 2, 690 + i * 17, 13, GOLD, true, 'center');
  });
}

function mapView(ctx, st, bigCool = false) {
  drawPyra(ctx);
  drawFront(ctx, st);
  drawArcs(ctx, st);
  drawVent(ctx, st);
  drawContracts(ctx, st);
  for (const name of ['CINDER', 'SLAG', 'BASALT', 'OBSIDIAN', 'COOLHARBOR', 'PUMICE', 'TEPHRA', 'SCORIA']) {
    drawWorld(ctx, name, st, bigCool && name === 'COOLHARBOR');
  }
}

// ---- SHOT 1: the cover — the PYRA belt as a place, WITH THE FORK PRICED ON THE MAP ----
function shotCover(ctx, st) {
  bg(ctx);
  mapView(ctx, st);
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15);
  hudStrip(ctx, st);
  titleBlock(ctx);
  frameLabel(ctx, 'PYRA BELT — SEVEN WORLDS');
  logLines(ctx, st, 16, 596, 3);
  pinch(ctx, st);
}

// ---- SHOT 2: the scan at SLAG ----
function shotScan(ctx, st) {
  bg(ctx);
  mapView(ctx, st);
  // scan rings on SLAG
  const b = WORLDS.SLAG;
  for (let i = 1; i <= 3; i++) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,207,122,${0.85 - i * 0.2})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + i * 22, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // the answer plate, top-center-left — clear of the title block
  const plate = 'A SULFUR VENT — THE NEXT LEG COSTS HALF';
  ctx.font = `700 15px ${FONT}`;
  const pw = ctx.measureText(plate).width + 28;
  pill(ctx, 560 - pw / 2, 60, pw, 30, 'rgba(14,9,26,0.92)');
  ctx.strokeStyle = '#7fe08a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(560 - pw / 2, 60, pw, 30, 8); ctx.stroke();
  shadowText(ctx, plate, 560, 80, 15, '#7fe08a', true, 'center');
  text(ctx, 'PETRA’S SCAN', 560, 106, 11, GOLD, true, 'center');
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15);
  hudStrip(ctx, st);
  titleBlock(ctx);
  logLines(ctx, st, 16, 596, 3);
  pinch(ctx, st);
}

// ---- SHOT 3: the CALDERA DIVE — the second mode IN MOTION at BASALT ----
function shotDive(ctx, st) {
  bg(ctx, true);
  const d = DIVE;
  // the caldera wall: molten bands sweeping the frame, in motion
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 150, W, 450); ctx.clip();
  const wallBands = [
    [150, 210, 'rgba(255,122,42,0.18)'], [210, 250, 'rgba(180,50,20,0.24)'],
    [250, 310, 'rgba(255,179,71,0.16)'], [310, 350, 'rgba(255,90,20,0.2)'],
    [350, 420, 'rgba(255,207,122,0.14)'], [420, 470, 'rgba(232,106,42,0.22)'],
    [470, 540, 'rgba(255,157,60,0.16)'], [540, 600, 'rgba(180,50,20,0.18)'],
  ];
  for (const [y0, y1, c] of wallBands) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let px = 0; px <= W; px += 32) ctx.lineTo(px, y0 + Math.sin(px * 0.012 + y0) * 14);
    for (let px = W; px >= 0; px -= 32) ctx.lineTo(px, y1 + Math.sin(px * 0.012 + y1) * 14);
    ctx.closePath(); ctx.fill();
  }
  // magma spray: diagonal, in motion
  ctx.strokeStyle = 'rgba(255,243,224,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const s of d.streaks) {
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(s.a) * s.len, s.y + Math.sin(s.a) * s.len);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,157,60,0.5)'; ctx.lineWidth = 1.5;
  for (const s of d.streaks) {
    ctx.beginPath();
    ctx.moveTo(s.x - 14, s.y + 10);
    ctx.lineTo(s.x - 14 + Math.cos(s.a) * s.len * 0.7, s.y + 10 + Math.sin(s.a) * s.len * 0.7);
    ctx.stroke();
  }
  // magma bursts
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.shadowColor = MAGMA; ctx.shadowBlur = 18;
  for (const burst of d.bursts) {
    ctx.beginPath();
    burst.forEach(([bx, by], i) => { if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by); });
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
  // the ship inside the wall, probe lit
  drawShip(ctx, d.ship.x, d.ship.y, 0.3, 1.3);
  // the trim ladder: three passes through the wall, down the right side
  for (const ring of d.ladder) {
    const done = st.diveStep >= ring.n;
    const current = st.diveStep + 1 === ring.n && !st.dove;
    ctx.save();
    ctx.strokeStyle = done ? '#7fe08a' : 'rgba(255,207,122,0.55)';
    ctx.lineWidth = current ? 4 : 2.5;
    if (current) { ctx.shadowColor = GOLD; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    text(ctx, `TRIM ${ring.n}`, ring.x, ring.y - 4, 13, done ? '#7fe08a' : ICE, true, 'center');
    text(ctx, '+2 MAGMA · −1 HULL', ring.x, ring.y + ring.r + 14, 9, '#d8a86a', false, 'center');
    if (current) text(ctx, '◀ YOU ARE HERE', ring.x - ring.r - 8, ring.y + 4, 11, GOLD, true, 'right');
  }
  text(ctx, 'SHELTER (H): NEXT TRIM +1 MAGMA · 0 HULL', 1120, 540, 10, PALE, true, 'center');
  // big HEAT gauge
  const pg = HEAT_GAUGE;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,243,224,0.25)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = EMBER; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, -Math.PI / 2, -Math.PI / 2 + (st.eruption / 4) * Math.PI * 2); ctx.stroke();
  ctx.restore();
  text(ctx, `${st.eruption}`, pg.x, pg.y + 8, 30, EMBER, true, 'center');
  text(ctx, heatLabel(st.eruption), pg.x, pg.y + pg.r + 22, 12, ICE, true, 'center');
  text(ctx, `MAGMA ${st.magma} — ${st.vented ? 'DIVE +8 · VENT −4' : `DIVE +${2 * st.diveStep} SO FAR`}`, pg.x, pg.y + pg.r + 44, 11, GOLD, true, 'center');
  // the dive ladder table, printed on the frame (left side) — on a
  // dark pill so the magma bursts behind it cannot strike the text
  pill(ctx, 8, 162, 250, 128, 'rgba(8,7,22,0.82)');
  ctx.strokeStyle = 'rgba(255,157,60,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(8, 162, 250, 128, 8); ctx.stroke();
  text(ctx, 'THE DIVE LADDER', 16, 176, 12, GOLD, true);
  DIVE_LADDER.forEach((line, i) => {
    text(ctx, line, 16, 198 + i * 18, 11, i === 2 ? '#7fe08a' : '#e8c8b0', i === 2, 'left');
  });
  // the verbs, on frame
  const verbs = 'T  TRIM · V  VENT · H  SHELTER';
  ctx.font = `700 13px ${FONT}`;
  const vw = ctx.measureText(verbs).width + 24;
  pill(ctx, 640 - vw / 2, 556, vw, 28, 'rgba(14,9,26,0.92)');
  ctx.strokeStyle = EMBER; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(640 - vw / 2, 556, vw, 28, 8); ctx.stroke();
  text(ctx, verbs, 640, 575, 13, PALE, true, 'center');
  // inset map: the VENT happening — the vent opened and glowing, L5
  // opening, PUMICE + TEPHRA lighting up, OBSIDIAN going dark as the
  // front takes it, the front AT SLAG
  const ix = 880, iy = 58, iw = 384, ih = 160;
  pill(ctx, ix, iy, iw, ih, 'rgba(8,7,22,0.88)');
  ctx.strokeStyle = 'rgba(255,157,60,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 10); ctx.stroke();
  text(ctx, 'PYRA — THE FRONT IS AT SLAG', ix + 14, iy + 20, 11, '#ffb08a', true);
  text(ctx, st.vented ? 'THE VENT IS OPEN — L5 OPENS' : 'VENT THE CALDERA (V) — L5 OPENS', ix + 14, iy + 42, 12, '#7fe08a', true);
  text(ctx, st.vented ? 'PUMICE + TEPHRA LIGHT UP — THE FAR SIDE JOINS' : 'PUMICE + TEPHRA WAIT BEYOND THE VENT', ix + 14, iy + 64, 11, GOLD, true);
  text(ctx, st.vented ? 'OBSIDIAN GOES DARK — THE FRONT TOOK IT' : `MAGMA ${st.magma} · HULL ${st.hull} — TRIM TO HARVEST`, ix + 14, iy + 86, 11, st.vented ? EMBER : '#d8b8f0', true);
  text(ctx, st.vented ? 'MAGMA 2 -> 10 -> 6 · HULL 96 -> 93' : `MAGMA ${st.magma} · HULL ${st.hull} — TRIM TO HARVEST`, ix + 14, iy + 108, 11, '#d8b8f0', true);
  // mini worlds — below the inset's text lines (text ends y 166)
  const mini = [['CINDER', 930, 208], ['SLAG', 985, 200], ['BASALT', 1040, 204], ['OBSIDIAN', 1100, 208], ['PUMICE', 1085, 182], ['TEPHRA', 1140, 174], ['COOLHARBOR', 1205, 188]];
  for (const [name, mx, my] of mini) {
    const dim = name === 'SLAG' || (name === 'OBSIDIAN' && st.vented);
    const gold = name === 'TEPHRA' || name === 'PUMICE';
    ctx.fillStyle = dim ? '#5d5a66' : gold ? GOLD : '#fff3e0';
    ctx.beginPath(); ctx.arc(mx, my, name === 'COOLHARBOR' ? 8 : 5, 0, Math.PI * 2); ctx.fill();
    if (name === 'OBSIDIAN' && st.vented) {
      ctx.strokeStyle = EMBER; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(mx - 8, my + 6); ctx.lineTo(mx + 8, my - 6); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(255,207,122,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(930, 208); ctx.lineTo(985, 200); ctx.lineTo(1040, 204); ctx.lineTo(1100, 208); ctx.stroke();
  ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(127,224,138,0.9)';
  ctx.beginPath(); ctx.moveTo(1040, 204); ctx.lineTo(1085, 182); ctx.lineTo(1140, 174); ctx.lineTo(1205, 188); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'CALDERA DIVE — INSIDE THE WALL', 16, 130, 13, ICE, true);
  hudStrip(ctx, st);
  logLines(ctx, st, 16, 600);
  pinch(ctx, st);
}

// ---- SHOT 4: the arrival — COOLHARBOR huge in PYRA's lee, the rewritten map ----
function shotArrival(ctx, st) {
  bg(ctx);
  mapView(ctx, st, st.won);
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.3);
  hudStrip(ctx, st);
  titleBlock(ctx);
  // the headline — centered left of the title block, clear of PYRA's disk
  ctx.font = '700 28px ' + SERIF; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d0';
  ctx.shadowColor = 'rgba(255,157,60,0.8)'; ctx.shadowBlur = 16;
  ctx.fillText(st.lost ? 'THE FRONT TOOK COOLHARBOR' : 'COOLHARBOR IS HOME', 620, 118);
  ctx.shadowBlur = 0;
  text(ctx, st.lost ? 'STRANDED AT OBSIDIAN' : 'THE FRONT STOPS AT THE LEE', 620, 150, 16, GOLD, true, 'center');
  logLines(ctx, st, 16, 596, 3);
  pinch(ctx, st);
}

export function drawShot(ctx, shot, st) {
  if (shot === 1) shotCover(ctx, st);
  else if (shot === 2) shotScan(ctx, st);
  else if (shot === 3) shotDive(ctx, st);
  else shotArrival(ctx, st);
}
