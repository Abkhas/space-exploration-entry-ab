// THE CALDERA ROAD — pure route state: legs, the scan, the caldera
// dive, the VENT vs SEAL fork, the three contracts, the rescue window,
// and the lose path. No DOM here: dev/state-test.mjs imports this file
// in Node and walks every branch. Every number on every screenshot
// comes from here, so the four frames agree with each other: fuel,
// magma, crew, hull, days, worlds, eruption and sites only ever move
// in the direction the log says they moved. No frame reverts a number.
//
// The pinch: L1 10 + L2 12 + L3 14 + L4 16 = 52 > FUEL 51 — and 52 is
// the cheapest OPEN route at the start (the cluster road is 47 but L5
// is closed: VENT costs 4 MAGMA, only 2 aboard). The only way through
// is the scan (L2 12 -> 6), the dive's magma, and the vent (which
// opens the cluster road) — or seal the vent: +8 FUEL now, and the far
// side is stranded forever. The vent feeds the front: it takes
// OBSIDIAN the morning after the vent, so the cluster road is the
// ONLY road home. The two outs are entangled, not parallel.

export const START = {
  days: 5, fuel: 51, fuelMax: 60, magma: 2, magmaMax: 10, hull: 96,
  crew: 4, crewMax: 6, worlds: 0, worldsMax: 7, sites: 0, sitesMax: 24,
  eruption: 1, at: 'CINDER', leg: 0, scanned: false, dove: false, diveStep: 0,
  sheltered: false, vented: false, sealed: false, obsidian: false,
  ashChart: false, rescued: false, magmaAtDiveStart: 2,
  mode: 'map', won: false, lost: false,
};

// The priced legs. L5 opens only after the VENT; L6/L7 are the cluster
// road home through the glass-city. SCORIA's leg is dead (struck on
// the map from shot 1 — the front took it before the run).
export const LEGS = [
  { id: 'L1', n: 1, from: 'CINDER', to: 'SLAG', base: 10 },
  { id: 'L2', n: 2, from: 'SLAG', to: 'BASALT', base: 12 },
  { id: 'L3', n: 3, from: 'BASALT', to: 'OBSIDIAN', base: 14 },
  { id: 'L4', n: 4, from: 'OBSIDIAN', to: 'COOLHARBOR', base: 16 },
  { id: 'L5', n: 5, from: 'BASALT', to: 'PUMICE', base: 8, ventOnly: true },
  { id: 'L6', n: 6, from: 'PUMICE', to: 'TEPHRA', base: 6 },
  { id: 'L7', n: 7, from: 'TEPHRA', to: 'COOLHARBOR', base: 11 },
];

export function legCost(leg, st) {
  if (leg.id === 'L2' && st.scanned) return 6; // Petra's scan halves L2: 12 -> 6
  if (leg.id === 'L6' && st.ashChart) return 4; // the ash chart reprices L6: 6 -> 4
  if (leg.id === 'L7' && st.obsidian) return 9; // the obsidian run reprices L7: 11 -> 9
  return leg.base;
}

// Fuel still needed from here to COOLHARBOR, at today's prices: the
// cheapest live route over the leg graph (Dijkstra — seven legs, no heap
// needed). L5 only counts after the VENT; the cluster road is 47 but
// closed at the start, so the cheapest honest route at the start is the
// main road, 52 — still more than the 51 aboard, which is why the
// pinch holds.
export function routeRemaining(st) {
  if (st.won) return 0;
  const dist = { [st.at]: 0 };
  const done = new Set();
  for (;;) {
    let best = null;
    for (const [node, d] of Object.entries(dist)) {
      if (!done.has(node) && (best === null || d < dist[best])) best = node;
    }
    if (best === null || best === 'COOLHARBOR') break;
    done.add(best);
    for (const leg of LEGS) {
      if (leg.from !== best) continue;
      if (leg.ventOnly && !st.vented) continue;
      if ((leg.id === 'L3' || leg.id === 'L4') && st.vented) continue; // the front took OBSIDIAN
      const nd = dist[best] + legCost(leg, st);
      if (dist[leg.to] === undefined || nd < dist[leg.to]) dist[leg.to] = nd;
    }
  }
  return dist.COOLHARBOR === undefined ? Infinity : dist.COOLHARBOR;
}

// The pinch line, re-derived for the state it is printed on.
export function pinchLine(st) {
  if (st.won) return st.days === 0 ? 'COOLHARBOR IS HOME — THE FRONT STOPS AT THE LEE.' : 'COOLHARBOR REACHED — A DAY TO SPARE, BUT THE FAR SIDE IS STRANDED.';
  if (st.leg === 0) return '10 + 12 + 14 + 16 = 52 FUEL TO REACH COOLHARBOR — YOU HAVE 51. THE SCAN, THE DIVE, AND THE VENT ARE THE ONLY WAY THROUGH — OR SEAL THE VENT AND STRAND THE FAR SIDE.';
  const rest = routeRemaining(st);
  if (st.at === 'SLAG' && !st.scanned) return `${rest} FUEL TO REACH COOLHARBOR — YOU HAVE ${st.fuel}. SCAN AT SLAG HALVES THE NEXT LEG.`;
  if (st.at === 'BASALT' && !st.vented && !st.sealed) return `${rest} FUEL TO REACH COOLHARBOR — YOU HAVE ${st.fuel}. DIVE THE CALDERA (D), THEN VENT (V) OR SEAL IT (X).`;
  if (st.at === 'BASALT' && st.vented) return `${rest} FUEL TO REACH COOLHARBOR — YOU HAVE ${st.fuel}. THE FAR SIDE IS OPEN — FLY L5 THROUGH THE CLUSTER. OBSIDIAN IS GONE.`;
  if (st.at === 'BASALT' && st.sealed) return `${rest} FUEL TO REACH COOLHARBOR — YOU HAVE ${st.fuel}. THE FAR SIDE IS STRANDED — FLY THE MAIN ROAD.`;
  if (st.at === 'OBSIDIAN') return `${rest} FUEL TO REACH COOLHARBOR — YOU HAVE ${st.fuel}. L4 IS THE LONG LEG.`;
  return `${rest} FUEL TO REACH COOLHARBOR — YOU HAVE ${st.fuel}.`;
}

// The eruption ladder: one step per day flown, capped at CATACLYSM.
export function eruptionFor(days) {
  return Math.min(4, 6 - days);
}
export const ERUPTION_NAMES = { 1: 'DORMANT', 2: 'RUMBLE', 3: 'ERUPTION', 4: 'CATACLYSM' };
export function eruptionName(e) { return ERUPTION_NAMES[e] || 'DORMANT'; }

// THE FRONT is a spatial lava front: it took SCORIA before the run,
// closes on CINDER, and eats one main-road world per day — CINDER on
// DAY 4, SLAG on DAY 3, BASALT on DAY 2, OBSIDIAN on DAY 1, and stops
// at COOLHARBOR's edge on DAY 0 (the harbor world is in PYRA's lee).
// THE VENT FEEDS THE FRONT: once vented, the front runs one world
// ahead from the morning after the vent — it takes OBSIDIAN on DAY 2
// instead of DAY 1, and stands at COOLHARBOR's edge a day early.
// Sealing keeps the slow front: OBSIDIAN falls on DAY 1, and the front
// stands AT OBSIDIAN on the seal arrival.
export function frontStep(st) {
  const base = Math.max(0, Math.min(5, 5 - st.days));
  if (!st.vented) return base;
  // the vent feeds the front from the morning after the vent (DAY 2)
  return Math.min(5, base + (st.days <= 2 ? 1 : 0));
}
export const FRONT_WORLDS = ['SCORIA', 'CINDER', 'SLAG', 'BASALT', 'OBSIDIAN', 'COOLHARBOR'];
export function frontWorld(st) { return FRONT_WORLDS[frontStep(st)]; }
export function frontLabel(st) {
  const step = frontStep(st);
  if (st.won) {
    if (st.sealed) return 'THE FRONT STANDS AT OBSIDIAN — A DAY BEHIND YOU';
    if (st.days === 0) return 'THE FRONT STOPS AT COOLHARBOR’S EDGE — THE LEE HOLDS';
    return `THE FRONT IS AT ${FRONT_WORLDS[step]} — COOLHARBOR A DAY EARLY`;
  }
  if (step === 0) return st.days >= 5 ? 'THE FRONT TOOK SCORIA BEFORE DAWN' : 'THE FRONT CLOSES ON CINDER';
  if (step === 1) return 'THE FRONT TOOK CINDER — IT CLOSES ON SLAG';
  if (step === 2) return 'THE FRONT IS AT SLAG';
  if (step === 3) return 'THE FRONT IS AT BASALT';
  if (step === 4) return 'THE FRONT TOOK OBSIDIAN — THE ROAD HOME IS THE FAR SIDE';
  return 'THE FRONT IS AT COOLHARBOR’S EDGE';
}

// The rescue window: TEPHRA's surveyor joins only if you arrive at
// TEPHRA by DAY 1 — the win path arrives on DAY 1, exactly on time.
// Arrive on DAY 0 and the glass-city is dark.
export function rescueWindowOpen(st) {
  return st.days >= 1;
}

// The caldera-dive ladder: one dive, at BASALT on DAY 3 (ERUPTION,
// step 3). Each TRIM is a pass through the caldera wall: +2 MAGMA,
// −1 HULL. SHELTER braces for the next gust: the next TRIM yields +1
// MAGMA and costs 0 HULL. Three trims complete the dive: +6 MAGMA
// base, +2 from Kito's dive yield, −3 HULL on the plain win path.
export const DIVE_TRIMS = 3;
export function diveYield(st) {
  const e = eruptionFor(st.days);
  return { magma: 2 * e, hull: e };
}

export function flyLeg(st, legId) {
  const leg = LEGS.find((l) => l.id === legId);
  if (!leg || st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], refused: true };
  }
  if (leg.from !== st.at) {
    return { st, log: [`THAT LEG IS NOT FROM HERE — YOU ARE AT ${st.at}.`], refused: true };
  }
  if (leg.ventOnly && !st.vented) {
    return { st, log: ['NO WAY THROUGH — VENT THE CALDERA.'], refused: true };
  }
  if (leg.id === 'L3' && st.vented) {
    return { st, log: ['OBSIDIAN IS GONE — THE FRONT TOOK IT.'], refused: true };
  }
  const cost = legCost(leg, st);
  if (st.fuel < cost) {
    const log = [`NOT ENOUGH FUEL for ${leg.to} (${cost}). FUEL ${st.fuel}.`];
    if (leg.to === 'COOLHARBOR') {
      log.push('STRANDED AT OBSIDIAN — THE FRONT TAKES COOLHARBOR AT DAY 0.');
      return { st: { ...st, mode: 'lost', lost: true, days: 0, eruption: 4 }, log, refused: true };
    }
    return { st, log, refused: true };
  }
  const next = { ...st, fuel: st.fuel - cost, days: st.days - 1,
    sites: st.sites + 3, at: leg.to, leg: leg.n };
  next.eruption = eruptionFor(next.days);
  const log = [`LEG ${leg.from} -> ${leg.to} — FUEL -${cost}. DAY ${next.days}.`];
  if (leg.to === 'COOLHARBOR') {
    next.mode = 'arrival'; next.won = true;
    next.worlds = st.worlds + 1;
    if (st.sealed) log.push('COOLHARBOR REACHED — BUT PUMICE AND TEPHRA ARE STRANDED FOREVER.');
    else log.push('COOLHARBOR IS HOME — THE FRONT STOPS AT THE LEE.');
    if (st.rescued) log.push('I CHARTED THE VENTS WHEN THEY WERE QUIET. TAKE ME HOME.');
    if (next.fuel <= 8) log.push('COOLHARBOR ON FUMES.');
  } else {
    next.worlds = st.worlds + 1;
    if (leg.to === 'PUMICE') {
      next.ashChart = true; next.sites += 1;
      log.push('THE ASH CHART IS DONE — L6: 6 -> 4. THE SHELTERED LANE IS CHARTED.');
    }
    if (leg.to === 'TEPHRA') {
      if (rescueWindowOpen(next)) {
        next.crew = 5; next.rescued = true; next.hull = Math.min(100, next.hull + 2); next.sites += 1;
        log.push('THE GLASS-CITY IS LIT — NIA SOLBERG JOINS. CREW 4/6 -> 5/6. HULL +2.');
        log.push('I CHARTED THE VENTS WHEN THEY WERE QUIET. TAKE ME HOME.');
      } else {
        log.push('THE GLASS-CITY IS DARK — TOO LATE. NO SURVEYOR ABOARD.');
      }
    }
    if (leg.to === 'BASALT') log.push('BASALT AHEAD — DIVE THE CALDERA (D), THEN VENT (V) OR SEAL IT (X).');
    if (leg.to === 'SLAG') log.push('SLAG AHEAD — SCAN HERE (SPACE). PETRA’S SCAN HALVES THE NEXT LEG.');
    if (leg.from === 'CINDER' && next.days === 4) log.push('CINDER GOES DARK BEHIND YOU — THE FRONT TAKES IT THIS MORNING.');
    if (leg.from === 'SLAG' && next.days === 3) log.push('SLAG GOES DARK BEHIND YOU — THE FRONT TAKES IT THIS MORNING.');
    if (leg.from === 'BASALT' && next.days === 2 && st.sealed) log.push('BASALT GOES DARK BEHIND YOU — THE FRONT TAKES IT THIS MORNING.');
    if (leg.from === 'BASALT' && next.days === 2 && st.vented) log.push('OBSIDIAN GOES DARK THIS MORNING — THE VENT FED THE FRONT.');
  }
  return { st: next, log, refused: false };
}

// Scan: at SLAG it answers — a sulfur vent, and the next leg costs
// half, repriced 12 -> 6 on the map. Anywhere else it finds nothing
// worth the next leg (at CINDER: still ash-belt, no answer).
export function scan(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], found: false };
  }
  if (st.at === 'SLAG' && !st.scanned) {
    return { st: { ...st, scanned: true, sites: st.sites + 1 },
      log: ['A SULFUR VENT — THE NEXT LEG COSTS HALF.', 'L2: 12 -> 6. PETRA’S SCAN.'],
      found: true };
  }
  if (st.at === 'CINDER') {
    return { st, log: ['SCAN — NOTHING BUT ASH AT CINDER.'], found: false };
  }
  return { st, log: [`SCAN AT ${st.at} — NO SULFUR VENT HERE.`], found: false };
}

// CALDERA DIVE: enter the caldera wall at BASALT on DAY 3. One dive
// only — the wall is spent after it.
export function dive(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.dove) return { st, log: ['THE CALDERA WALL IS SPENT — YOU ALREADY DOVE.'], ok: false };
  if (st.at !== 'BASALT' || st.days !== 3) {
    return { st, log: ['NO CALDERA WALL HERE — ONLY AT BASALT, DAY 3.'], ok: false };
  }
  const next = { ...st, mode: 'dive', sheltered: false, magmaAtDiveStart: st.magma };
  // diveStep is NOT reset on re-entry: exiting mid-dive and coming
  // back resumes the climb — otherwise magma could be farmed by
  // re-entering. The dive completes at 3 trims, once, ever.
  return { st: next, log: ['CALDERA DIVE — INSIDE THE WALL. TRIM (T) TO HARVEST MAGMA.'], ok: true };
}

// TRIM: one pass through the caldera wall. +2 MAGMA, −1 HULL — or +1
// MAGMA, 0 HULL if sheltered for the gust. Three trims complete the
// dive and return to the map: Kito's dive yield (+2 MAGMA) lands on
// completion, the obsidian is taken aboard (THE OBSIDIAN RUN starts),
// and the dive counts a site.
export function trim(st) {
  if (st.mode !== 'dive' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  const sheltered = !!st.sheltered;
  const gain = sheltered ? 1 : 2;
  const cost = sheltered ? 0 : 1;
  const next = { ...st, magma: st.magma + gain, hull: st.hull - cost,
    diveStep: st.diveStep + 1, sheltered: false };
  const log = [sheltered
    ? `SHELTERED TRIM — MAGMA +${gain} (${st.magma} -> ${next.magma}). NO HULL LOST.`
    : `TRIM — MAGMA +${gain} (${st.magma} -> ${next.magma}). HEAT CLIP — HULL ${st.hull} -> ${next.hull}.`];
  if (next.diveStep >= DIVE_TRIMS) {
    next.mode = 'map'; next.dove = true; next.sites = st.sites + 1;
    next.magma = st.magma + gain + 2; // Kito's dive yield: +2 MAGMA on completion
    next.obsidian = true;
    log.push(`CALDERA DIVE DONE — MAGMA ${st.magmaAtDiveStart} -> ${next.magma} (+${next.magma - st.magmaAtDiveStart}). KITO’S YIELD. OBSIDIAN ABOARD.`);
  }
  return { st: next, log, ok: true };
}

// SHELTER: brace for the next gust — the next TRIM is gentler.
export function shelter(st) {
  if (st.mode !== 'dive' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.sheltered) return { st, log: ['ALREADY BRACED FOR THE NEXT GUST.'], ok: false };
  return { st: { ...st, sheltered: true }, log: ['SHELTER — BRACED. THE NEXT TRIM IS GENTLE.'], ok: true };
}

// VENT: spend 4 MAGMA to vent the caldera at BASALT — the vent is
// opened and glowing, and leg L5 BASALT→PUMICE OPENS: PUMICE + TEPHRA
// join the road. AND the vent feeds the front: the lava front
// advances one extra world — it takes OBSIDIAN the morning after the
// vent, L3/L4 die, and the cluster road is the ONLY road home.
export function vent(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'BASALT') return { st, log: ['NOTHING TO VENT HERE — THE VENT IS AT BASALT.'], ok: false };
  if (st.vented) return { st, log: ['THE VENT IS ALREADY OPEN — THE FAR SIDE IS OPEN.'], ok: false };
  if (st.sealed) return { st, log: ['THE VENT IS SEALED COLD — THE FAR SIDE IS STRANDED.'], ok: false };
  if (st.magma < 4) return { st, log: [`NOT ENOUGH MAGMA TO VENT (4). MAGMA ${st.magma} — DIVE FIRST.`], ok: false };
  const next = { ...st, vented: true, magma: st.magma - 4, sites: st.sites + 1 };
  return { st: next,
    log: [`THE VENT IS OPEN — MAGMA ${st.magma} -> ${next.magma} (-4). L5 OPENS.`,
      'THE VENT FEEDS THE FRONT — OBSIDIAN GOES DARK. THE ROAD HOME IS THE FAR SIDE NOW.'],
    ok: true };
}

// SEAL: seal the vent instead — spend 2 MAGMA, +8 FUEL now, but the
// vent goes cold: L5 never opens, PUMICE + TEPHRA are STRANDED
// forever, HULL −2 (Joss's seal plating halves the −4 backlash), and
// the front stays SLOW — it takes OBSIDIAN on DAY 1, a day later than
// the vent path, so the main road L3 + L4 stays open.
export function seal(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'BASALT') return { st, log: ['NOTHING TO SEAL HERE — THE VENT IS AT BASALT.'], ok: false };
  if (st.sealed) return { st, log: ['THE VENT IS ALREADY SEALED.'], ok: false };
  if (st.vented) return { st, log: ['THE VENT IS ALREADY OPEN — THE FAR SIDE IS OPEN.'], ok: false };
  if (st.magma < 2) return { st, log: [`NOT ENOUGH MAGMA TO SEAL (2). MAGMA ${st.magma}.`], ok: false };
  const next = { ...st, sealed: true, magma: st.magma - 2, fuel: st.fuel + 8,
    hull: st.hull - 2, sites: st.sites + 1 };
  return { st: next,
    log: [`THE VENT IS SEALED — FUEL +8 (${st.fuel} -> ${next.fuel}). MAGMA ${st.magma} -> ${next.magma}.`,
      'PUMICE AND TEPHRA ARE STRANDED FOREVER.',
      `SEAL BACKLASH — HULL ${st.hull} -> ${next.hull} (-2, JOSS’S PLATING). THE FRONT STAYS SLOW.`],
    ok: true };
}

// Shot states: each is START played forward by the moves its log
// describes. `ship` places SV PYRE; `front` is derived from the state.
export function stateFor(shot) {
  if (shot === 1) return { ...START, shot: 1, mode: 'map',
    ship: { x: 150, y: 340, angle: 0.4 },
    log: [
      'SCORIA IS GONE. THE FRONT TOOK IT BEFORE DAWN.',
      'THE FRONT TAKES ONE WORLD A DAY. FLY FASTER THAN IT.',
    ]};
  if (shot === 2) return { // L1 flown (10): FUEL 51 -> 41, DAYS 5 -> 4, ERUPTION DORMANT -> RUMBLE, SITES 0 -> 3
    // Scan at SLAG: L2 12 -> 6, SITES 3 -> 4.
    // The front took CINDER behind you (logged).
    ...START, shot: 2, mode: 'map', at: 'SLAG', leg: 1, fuel: 41, days: 4,
    eruption: 2, worlds: 1, sites: 4,
    scanned: true,
    ship: { x: 430, y: 520, angle: 0.2 },
    log: [
      'A SULFUR VENT — THE NEXT LEG COSTS HALF. L2: 12 -> 6.',
      'PETRA’S SCAN — THE FRONT CLOSES ON SLAG.',
    ]};
  if (shot === 3) return { // L2 scan-halved (6): FUEL 41 -> 35, DAYS 4 -> 3, ERUPTION RUMBLE -> ERUPTION, SITES 4 -> 7
    // CALDERA DIVE (in motion): MAGMA 2 -> 10 (+8: +6 base +2 Kito), HULL 96 -> 93 (-3), SITES 7 -> 8.
    // VENT the caldera (4 MAGMA): MAGMA 10 -> 6, L5 OPENS, SITES 8 -> 9.
    // The vent feeds the front: OBSIDIAN goes dark the morning after (logged).
    // The front also takes SLAG behind you (logged).
    ...START, shot: 3, mode: 'dive', at: 'BASALT', leg: 2, fuel: 35, days: 3,
    eruption: 3, worlds: 2, sites: 9, magma: 6, hull: 93,
    scanned: true, dove: true, diveStep: 3, vented: true, obsidian: true,
    ship: { x: 640, y: 430, angle: 0.3 },
    log: [
      'CALDERA DIVE — MAGMA +8 (2 -> 10). HEAT CLIP — HULL 96 -> 93.',
      'THE VENT IS OPEN — MAGMA 10 -> 6. L5 OPENS. OBSIDIAN GOES DARK.',
    ]};
  // Arrival: L5 (8): FUEL 35 -> 27, DAYS 3 -> 2, SITES 9 -> 12.
  // At PUMICE: THE ASH CHART completes — L6 6 -> 4, SITES 12 -> 13.
  // L6 charted (4): FUEL 27 -> 23, DAYS 2 -> 1, SITES 13 -> 16.
  // At TEPHRA, inside the rescue window (DAY 1): CREW 4 -> 5, HULL 93 -> 95 (+2), SITES 16 -> 17.
  // L7 obsidian-run (9): FUEL 23 -> 14, DAYS 1 -> 0, SITES 17 -> 20. WON.
  return { ...START, shot: 4, mode: 'arrival', at: 'COOLHARBOR', leg: 7, fuel: 14, days: 0,
    eruption: 4, worlds: 5, sites: 20, magma: 6, hull: 95, crew: 5,
    scanned: true, dove: true, diveStep: 3, vented: true, obsidian: true,
    ashChart: true, rescued: true,
    won: true,
    ship: { x: 880, y: 540, angle: -0.4 },
    log: [
      'THE VENT FED THE FRONT — OBSIDIAN IS GONE. THE FAR SIDE IS THE ROAD HOME.',
      'COOLHARBOR IS HOME — THE FRONT STOPS AT THE LEE.',
      'I CHARTED THE VENTS WHEN THEY WERE QUIET. TAKE ME HOME.',
    ]};
}
