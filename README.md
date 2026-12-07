# THE CALDERA ROAD — The Eye of Pyra

Captain Sable Okafor flies survey-ship SV PYRE through the moon-belt
of the lava giant PYRA, to the cooled harbor-world COOLHARBOR before
THE GREAT ERUPTION — a lava front eating one world a day — swallows
the belt. Every vent you open joins the far side of the map and every
vent you seal strands it forever, and the vent you open feeds the
eruption that is chasing you.

## The game

Seven worlds of the PYRA belt: CINDER (start — ash-grey with a
glowing rift), SLAG (sulfur vents), BASALT (black glass flows),
OBSIDIAN (a lava-lake eye), COOLHARBOR (destination — the blue-green
harbor world in PYRA's lee), plus the detached cluster PUMICE (pale
rafts) + TEPHRA (the glass-city world). SCORIA is already swallowed —
the front took it before the run.

- **Fly** moon to moon — legs cost FUEL, priced on the arcs.
- **Scan** at SLAG — a sulfur vent halves the next leg (12 → 6).
- **Dive** the caldera wall at BASALT (second view: inside the
  caldera in motion, heat gauge, magma spray, MAGMA ticking up).
  MAGMA is the second resource: harvested by the CALDERA DIVE, spent
  to VENT a pressure vent or SEAL it.
- **The fork, at THE VENT:** VENT (4 MAGMA) opens leg L5 — PUMICE +
  TEPHRA join the road, the cluster lights up, the road bends through
  it — AND the vent feeds the front: it takes OBSIDIAN the morning
  after the vent, L3/L4 die, and the cluster road is the ONLY road
  home. SEAL (2 MAGMA, +8 FUEL now) seals the vent cold and strands
  the far side forever, but keeps the slow front and the main road.
  The fork rewrites the map AND eats the clock.
- **Three contracts, as tags on the map:** RESCUE NIA SOLBERG at
  TEPHRA (by DAY 1 — the surveyor joins, CREW +1, HULL +2), THE
  OBSIDIAN RUN at BASALT (obsidian aboard in the dive reprices L7
  11 → 9), THE ASH CHART at PUMICE (charting the ash plume reprices
  L6 6 → 4).
- **The rescue window:** TEPHRA's surveyor Nia Solberg joins only if
  you arrive at TEPHRA by DAY 1 — the win path arrives exactly on time.
- **The pinch:** 52 FUEL to reach COOLHARBOR — you have 51. The scan,
  the dive, and the vent are the only way through — or seal the vent
  and strand the far side.

## Keys

- `1–9` select a leg, `ENTER` fly it
- `SPACE` scan · `D` dive the caldera wall · `T` trim · `H` shelter
- `V` vent the caldera · `X` seal the vent
- `ESC` leave the dive · `R` restart after arrival or loss
- `WASD` / arrows steer the ship

## Files

- `game/src/state.js` — route math, the fork, the dive ladder, the
  rescue window, the front's drift; every screenshot's numbers come
  from here
- `game/src/pyra.js` — the lava giant, the Caldera Eye, the front
- `game/src/belt.js` — worlds, arcs, cluster, the vent, contracts
- `game/src/dive.js` — the caldera-dive view
- `game/src/render.js` — the canvas renderer
- `game/src/main.js` — playable loop + deterministic shot mode
- `dev/state-test.mjs` — checks over every branch
- `dev/live-playtest.mjs` — CDP key playthroughs of every win/lose path
- `dev/shoot.mjs` — deterministic re-shoot via CDP
- `dev/run-gate.sh` — run-gate 2× as user `nobody`, byte-identical

## Verification

- `node dev/state-test.mjs` — all pass
- `node dev/live-playtest.mjs` — win paths flown by keys, 0 page errors
- `sh dev/run-gate.sh` — two `nobody` runs byte-identical, dossier ≤800 KB
- Kit check on the head commit with fresh kit 148: 0 failed except
  `transcripts_present` (the parent's bundle step).
