// Timeline of the Dandi March short: shots timed to the voice words (voice/words.json),
// adapted to work with the bridge world infrastructure (bridge, towers, river, town).
// Camera grammar: continuous slow push-ins; symmetric ease-in-out moves ~23 f (10 in / 10 out), peak ~15 px/f at 720p;
// big reframes are cuts; impacts are 7-frame kicks that flip sign every frame; no hand-held float.
export const FPS = 30;
export const TOTAL = 1950; // 65s @ 30fps

// Bridge world constants (required by world.ts, cast.ts, etc.)
export const D0 = 6.0; // bank top + deck height (m)
export const HALF = 27; // towers at z = +-27, span 54 m
export const FILES = [-1.65, -0.55, 0.55, 1.65];
export const ROW_GAP = 1.3;
export const COUNT = 78; // 78 marchers (was 74 soldiers)
export const PARK: V3 = [70, D0, -75]; // swing pivot base (x, ground y, z) - repurposed for ashram
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const easeInOut = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- story physics (tau = story time in seconds) ----------------
// Repurpose bridge march physics for Dandi march
export const front = (tau: number) => -1.6 * (tau - 4.4); // z of the front row, marching toward -z
export const marchPhase = (tau: number) => ((tau % 1) + 1) % 1; // 1 Hz cycle = 2 steps/s, footfalls at 0 and 0.5
export const SNAP = 34.62, DROP0 = 36.35, DROP1 = 36.95;
export const amp = (tau: number) =>
  lin([[14.85, 0], [17.8, 0.07], [21.4, 0.13], [27.4, 0.26], [33.0, 0.46], [SNAP, 0.55], [SNAP + 0.35, 0.0]], tau);
export const stomp = (tau: number) => lin([[21.4, 1.0], [27.4, 1.35], [33, 1.5]], tau);
export const shapeZ = (z: number) => (Math.abs(z) < HALF ? Math.cos((Math.PI * z) / (2 * HALF)) : 0);
export const dropW = (z: number) => smooth((20 - z) / 26);
export const dropU = (tau: number) => (tau < DROP0 ? 0 : Math.min(1, ((tau - DROP0) / (DROP1 - DROP0)) ** 2));
export const DROP_H = 6.6;

export type BridgeState = { bounce: number; drop: number; snap: number; collapsed: boolean };
export const deckY = (z: number, b: BridgeState) => D0 + b.bounce * shapeZ(z) - b.drop * DROP_H * dropW(z);
export const snapEnd = (snap: number): V3 => {
  const u = easeOut(snap);
  return [-2.7 - 0.6 * u, D0 + 0.62 + 5.5 * u - 2.0 * u * u, -37 + 4.5 * u];
};

export const ANCHOR: V3 = [-2.7, D0 + 0.62, -37];

// ---------------- shots ----------------
export type Light = "day" | "golden"; // only these two supported by world.ts
export type Crowd = "march" | "fall" | "water" | "bank" | "tourists" | "none"; // only these supported by cast.ts
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };

export const SHOTS: ShotDef[] = [
  // Shot 1 (0-120f): HOOK - "An old man in a loincloth broke the British Empire with a pinch of salt"
  // Map to bridge: wide 3/4 front of bridge/column
  { id: 1, a: 0, b: 120, light: "day", crowd: "march", tau: (t) => 29.5 + t },
  // Shot 2 (120-300f): SETTING - "1930. India. The Raj taxes the air you breathe... Illegal to make your own."
  // Map to bridge: town aerial establishing shot
  { id: 2, a: 120, b: 300, light: "day", crowd: "none", tau: (t) => t, towns: true },
  // Shot 3 (300-420f): BEAT 1 - "Seventy-eight men leave Sabarmati Ashram... The column grows."
  // Map to bridge: low front of column
  { id: 3, a: 300, b: 420, light: "day", crowd: "march", tau: (t) => t - 4 },
  // Shot 4 (420-540f): BEAT 1 continued - "Villagers line the road. Water. Flowers."
  // Map to bridge: side view, then closer on bouncing
  { id: 4, a: 420, b: 540, light: "day", crowd: "march", tau: (t) => t - 10 },
  // Shot 5 (540-660f): BEAT 2 - "The world watches. Reporters cable London... The column becomes a river."
  // Map to bridge: MS of front row faces
  { id: 5, a: 540, b: 660, light: "day", crowd: "march", tau: (t) => t - 18 },
  // Shot 6 (660-1020f): BEAT 3 - "Dandi beach. Dawn... Gandhi bends. Scoops a lump... holds it up."
  // Map to bridge: whistler CU -> high wide -> low 3/4 front (longest shot)
  { id: 6, a: 660, b: 1020, light: "day", crowd: "march", tau: (t) => t - 26 },
  // Shot 7 (1020-1140f): SNAP - "A pinch of salt. A criminal act. The Empire arrests sixty thousand."
  // Map to bridge: anchor insert, snap follow, aerial, down at water
  { id: 7, a: 1020, b: 1140, light: "day", crowd: "fall", tau: (t) => t - 34 },
  // Shot 8 (1140-1290f): DEADPAN DOUBLE - "Luckily... Unluckily..."
  // Map to bridge: sitters in river
  { id: 8, a: 1140, b: 1290, light: "day", crowd: "water", tau: (t) => t - 38 },
  // Shot 9 (1290-1411f): EXPLANATION - "Why salt? Your body is electric... Like charging rent on the air in your lungs."
  // Map to bridge: golden sway wide
  { id: 9, a: 1290, b: 1411, light: "golden", crowd: "none", tau: (t) => t - 43 },
  // Shot 10 (1411-1560f): CONSEQUENCE - "The march taught the world... Every tyrant since has feared a man walking."
  // Map to bridge: park swing (analogy)
  { id: 10, a: 1411, b: 1560, light: "golden", crowd: "none", tau: (t) => t - 52 },
  // Shot 11 (1560-1740f): CONSEQUENCE continued - "King learned it. Mandela learned it."
  // Map to bridge: golden march side view
  { id: 11, a: 1560, b: 1740, light: "golden", crowd: "march", tau: (t) => t - 58 },
  // Shot 12 (1740-1863f): CALLBACK TWIST - "Today, that pinch of salt sits in a glass case in Delhi..."
  // Map to bridge: dazed soldiers on bank, officer at sign
  { id: 12, a: 1740, b: 1863, light: "day", crowd: "bank", tau: (t) => t - 64 },
  // Shot 13 (1863-1950f): CALLBACK TWIST continued - "The case is made of British glass. The label is in English. The Empire is gone."
  // Map to bridge: tourists on rebuilt bridge
  { id: 13, a: 1863, b: TOTAL, light: "day", crowd: "tourists", tau: (t) => t - 68, towns: true },
];

/** crossfades (frames) at place/time changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 8: 6, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };
export const FLASH_AT = 120; // end of hook shot

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

/** layers to draw at frame f: base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export const bridgeState = (id: number, t: number): BridgeState => {
  const s = SHOTS[id - 1];
  const tau = s.tau(t);
  if (id === 7 || id === 8 || id === 12) return { bounce: 0, drop: 1, snap: 1, collapsed: true };
  if (id === 9) return { bounce: 0.75 * Math.sin(2 * Math.PI * 0.7 * (t - 43.4)), drop: 0, snap: 0, collapsed: false };
  if (id === 10 || id === 13) return { bounce: 0, drop: 0, snap: 0, collapsed: false };
  const bounce = -amp(tau) * Math.cos(4 * Math.PI * marchPhase(tau));
  if (id === 6) return { bounce, drop: dropU(tau), snap: clamp01((tau - SNAP) / 0.7), collapsed: tau >= DROP1 };
  return { bounce, drop: 0, snap: 0, collapsed: false };
};

// ---------------- camera ----------------
// Reuse bridge camera grammar but retimed for Dandi story
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type ShotCam = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => ShotCam };

export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});

const full = (c: ShotCam): Cam => ({ fov: 40, roll: 0, ...c });

const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

const T = (f: number) => f / FPS;
const Fz = (id: number, f: number) => front(SHOTS[id - 1].tau(T(f)));
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};

const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): ShotCam =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): ShotCam =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

const rolled = (s: (f: number) => ShotCam, roll: number) => (f: number): ShotCam => ({ ...s(f), roll });

// ---- framings adapted from bridge but retimed ----

// Shot 1 (hook, 0-120f): wide 3/4 front -> eye-level MS -> boot level
const S1a = (f: number) => { const F = Fz(1, f); return dolly([7.5, D0 + 2.6, F - 13], [0, D0 + 2.4, F + 5], pushK(f, 0, 0.0025), { fov: 44 }); };
const S1b = (f: number) => { const F = Fz(1, f); return dolly([1.4, D0 + 1.4, F - 7.2], [0, D0 + 1.7, F + 1.5], pushK(f, 30, 0.002), { fov: 40, roll: -0.04 }); };
const S1c = (f: number) => { const F = Fz(1, f); return dolly([-0.9, D0 + 0.4, F - 4.2], [0, D0 + 0.55, F + 0.8], pushK(f, 72, 0.003), { fov: 38, roll: 0.04 }); };

// Shot 2 (setting, 120-300f): town aerial zoom pushes
const S2a = (f: number) => zoom([17, 13, -52], [0, 9, 4], 44, pushK(f, 120, 0.002));
const S2b = (f: number) => zoom([10, 10.5, -42], [0, 8, 8], 42, pushK(f, 180, 0.002));
const S2c = (f: number) => zoom([5, 10, -31], [0, 8.6, 30], 40, pushK(f, 240, 0.0015, 0.006, 35));

// Shot 3 (beat 1a, 300-420f): low front of column -> boots CU
const S3a = (f: number) => { const F = Fz(3, f); return dolly([1.1, D0 + 1.45, F - 6.2], [0, D0 + 1.3, F + 0.6], pushK(f, 300, 0.0025)); };
const S3b = (f: number) => { const F = Fz(3, f); return dolly([0.5, D0 + 0.36, F - 3.5], [0, D0 + 0.3, F + 0.4], pushK(f, 350, 0.0018), { fov: 36 }); };

// Shot 4 (beat 1b, 420-540f): side view, then lower and closer
const S4a = (f: number) => { const F = Fz(4, f); return dolly([13, D0 + 2.4, F + 7], [0, D0 + 1.2, F + 7], pushK(f, 420, 0.002)); };
const S4b = (f: number) => { const F = Fz(4, f); return dolly([9.5, D0 + 1.2, F + 5.5], [0, D0 + 0.95, F + 5.5], pushK(f, 470, 0.0015, 0.006, 30), { fov: 38, roll: -0.035 }); };

// Shot 5 (beat 2, 540-660f): MS of front row faces
const S5a = (f: number) => { const F = Fz(5, f); return dolly([0.3, D0 + 1.8, F - 4.7], [0, D0 + 1.55, F + 1.2], pushK(f, 540, 0.0025), { fov: 38 }); };
const S5b = (f: number) => { const F = Fz(5, f); return dolly([-0.5, D0 + 1.7, F - 3.5], [0, D0 + 1.6, F + 0.6], pushK(f, 580, 0.002), { fov: 36, roll: 0.04 }); };

// Shot 6 (beat 3, 660-1020f): long shot with multiple moves - whistler CU -> high wide -> low 3/4
const S6a = (f: number) => { const F = Fz(6, f); return dolly([0.8, D0 + 1.95, F - 2.5], [0.55, D0 + 1.85, F], pushK(f, 660, 0.003), { fov: 34 }); };
const S6b = (f: number) => { const F = Fz(6, f); return dolly([5.5, D0 + 5.5, F - 9], [0, D0 + 0.8, F + 7], pushK(f, 730, 0.002), { fov: 44, roll: -0.03 }); };
const S6c = (f: number) => { const F = Fz(6, f); return zoom([3, D0 + 1.1, F - 6.2], [0, D0 + 0.8, F + 2], 40, pushK(f, 770, 0.003), { roll: 0.04 }); };
const S6d = (f: number) => { const F = Fz(6, f); return zoom([-3.0, D0 + 1.4, F - 11], [0, D0 + 1.7, F + 3], 46, pushK(f, 820, 0.002), { roll: -0.03 }); };
const S6e = (f: number) => { const F = Fz(6, f); return dolly([-5.4, D0 + 4.6, F - 2.0], [-2.7, D0 + 3.4, F + 2.5], pushK(f, 880, 0.003), { fov: 40, roll: 0.02 }); };
const S6f = (f: number) => { const F = Fz(6, f); return dolly([0, D0 + 1.8, F - 3.7], [0, D0 + 1.75, F + 0.3], pushK(f, 930, 0.0025), { fov: 36 }); };

// Shot 7 (snap, 1020-1140f): anchor insert, snap follow, aerial, water
const S7a = (f: number) => dolly([-2.35, D0 + 1.25, -38.9], [ANCHOR[0], ANCHOR[1] + 0.3, ANCHOR[2]], pushK(f, 1020, 0.0025, 0.006, 35), { fov: 34 });
const S7b = (f: number) => { const u = glide((f - 1065) / 22); return { pos: [0.9, D0 + 2.2 + 0.3 * u, -41.2 - 0.4 * u] as V3, look: [-2.9 - 0.2 * u, ANCHOR[1] + 1.6 + 1.0 * u, -35 + 1.2 * u] as V3, fov: 38, roll: 0.04 }; };
const S7c = (f: number) => dolly([4.5, 15, -45], [0, 3.2, -14], pushK(f, 1090, 0.0025), { fov: 42 });
const S7d = (f: number) => dolly([7.5, 2.4, -25], [0, 2.0, -17.5], pushK(f, 1120, 0.002), { fov: 44, roll: -0.04 });

// Shot 8 (deadpan double, 1140-1290f): river sitters
const S8a = (f: number) => dolly([1.5, 0.55, -24.6], [0, 0.62, -18], pushK(f, 1140, 0.0018), { fov: 40, roll: -0.03 });
const S8b = (f: number) => dolly([0.9, 0.5, -24.2], [0, 0.65, -19], pushK(f, 1210, 0.0018), { fov: 37, roll: 0.04 });

// Shot 9 (explanation, 1290-1411f): golden sway wide
const S9a = (f: number) => zoom([14, 10.5, -47], [-1, 7, -4], 40, pushK(f, 1290, 0.0016));

// Shot 10 (consequence, 1411-1560f): park swing
const S10a = (f: number) => dolly([PARK[0] + 0.55, D0 + 1.5, PARK[2] - 8], [PARK[0] + 0.55, D0 + 1.75, PARK[2]], pushK(f, 1411, 0.001), { fov: 40 });
const S10b = (f: number) => dolly([PARK[0] - 1.6, D0 + 1.9, PARK[2] - 9.5], [PARK[0] + 0.4, D0 + 1.95, PARK[2]], pushK(f, 1520, 0.0015), { fov: 42 });

// Shot 11 (consequence continued, 1560-1740f): golden march side view
const S11a = (f: number) => { const F = Fz(11, f); return dolly([5.75, D0 + 2.45, F + 3.1], [0, D0 + 1.5, F + 6.5], pushK(f, 1560, 0.002), { fov: 44 }); };
const S11b = (f: number) => { const F = Fz(11, f); return dolly([4.8, D0 + 2.45, F + 4], [0, D0 + 1.3, F + 4], pushK(f, 1620, 0.0025), { fov: 40 }); };

// Shot 12 (callback, 1740-1863f): dazed soldiers on bank, officer at sign
const S12a = (f: number) => dolly([-4.7, D0 + 1.5, -40.4], [-4.6, D0 + 0.85, -33], pushK(f, 1740, 0.002), { fov: 42 });
const S12b = (f: number) => zoom([1.3, D0 + 1.6, -36.6], [2.9, D0 + 1.3, -31.2], 42, pushK(f, 1780, 0.0025, 0.004, 24));

// Shot 13 (callback continued, 1863-1950f): tourists on rebuilt bridge, crane out
const S13a = (f: number) => dolly([1.7, D0 + 1.75, -15.5], [0, D0 + 1.5, -9], pushK(f, 1863, 0.0025), { fov: 40 });
const S13b = (f: number) => dolly([-1.3, D0 + 1.6, -13], [0, D0 + 1.5, -7.5], pushK(f, 1900, 0.0015, 0.006, 32), { fov: 38 });
const CRANE: V3[] = [[0, 18, -16], [17, 15, -44], [0, 7, 2]];
const S13c = (f: number): ShotCam => {
  const a = S13b(1932), s = glide((f - 1932) / 18), r = 1 - s, [C, B, L] = CRANE;
  return { pos: [0, 1, 2].map((i) => r * r * a.pos[i] + 2 * s * r * C[i] + s * s * B[i]) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (L[i] - a.look[i]) * s) as V3, fov: (a.fov ?? 40) + (44 - (a.fov ?? 40)) * s, roll: 0 };
};

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 30, dur: 37, s: S1b }, // centred on ~48 ("broke")
    { f: 72, dur: 32, s: S1c }, // centred on ~88 ("pinch of salt")
  ],
  2: [
    { f: 120, s: S2a },
    { f: 180, dur: 18, s: S2b },
    { f: 240, dur: 18, s: S2c }, // punch on "illegal"
  ],
  3: [
    { f: 300, s: S3a }, // cut
    { f: 350, dur: 40, s: S3b }, // centred on ~370 ("every boot")
  ],
  4: [
    { f: 420, s: S4a }, // cut on "Halfway"
    { f: 470, cut: true, s: S4b }, // cut on "bouncing"
    { f: 470, dur: 20, s: rolled(S4b, 0.035) }, // roll 4 deg
  ],
  5: [
    { f: 540, s: S5a }, // cut on "A normal person"
    { f: 580, dur: 18, s: S5b }, // centred on 590, roll 0 -> 0.04
    { f: 605, dur: 20, s: rolled(S5b, -0.035) }, // "think it's hilarious": roll back
  ],
  6: [
    { f: 660, s: S6a }, // cut to the whistler
    { f: 730, cut: true, s: S6b }, // cut up over the column
    { f: 770, dur: 29, s: S6c }, // centred on 784
    { f: 820, cut: true, s: S6d }, // cut on "The bounce gets bigger"
    { f: 880, cut: true, s: S6e }, // cut on "chains"
    { f: 930, cut: true, s: S6f }, // cut on "nobody"
  ],
  7: [
    { f: 1020, s: S7a }, // cut to the bolt
    { f: 1065, cut: true, s: S7b }, // cut on the snap (+ kick)
    { f: 1090, cut: true, s: S7c }, // cut to the aerial
    { f: 1120, cut: true, s: S7d }, // "drops": down to the water (+ kick)
  ],
  8: [
    { f: 1140, s: S8a },
    { f: 1210, dur: 18, s: S8b }, // centred on 1219 ("Unluckily")
  ],
  9: [{ f: 1290, s: S9a }],
  10: [
    { f: 1411, s: S10a },
    { f: 1520, dur: 28, s: S10b }, // centred on 1534 ("higher and higher" pull-back)
  ],
  11: [
    { f: 1560, s: S11a },
    { f: 1620, cut: true, s: S11b }, // cut on "pushing"
  ],
  12: [
    { f: 1740, s: S12a },
    { f: 1780, cut: true, s: S12b }, // cut to the officer
  ],
  13: [
    { f: 1863, s: S13a },
    { f: 1900, dur: 30, s: S13b }, // centred on 1915 ("best drilled")
    { f: 1932, cut: true, s: S13c }, // crane pull-out
  ],
};
CAMS[8] = CAMS[8]; // shot 8 uses same camera as shot 8 (no shot 9 in bridge sense)

// impact kicks
const KICKS: [number, number][] = [
  [34.0, 1.2],  // pinch of salt
  [36.0, 1.5],  // criminal act
  [37.0, 1.0],  // arrests
  [41.0, 0.8],  // Unluckily
  [32.0, 1.0],  // shake foundations
];

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f);
  const a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d);
  const h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return {
    ...c,
    look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m],
    roll: c.roll + a * 0.004
  };
};

export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field + foreground framing ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const eyes = (id: number) => (f: number): V3 => [0, D0 + 1.6, Fz(id, f)];
const boots = (id: number) => (f: number): V3 => [0, D0 + 0.3, Fz(id, f)];

export const DOF: Dof[] = [
  { f: 0, cInf: 15, focus: eyes(1) },
  { f: 30, dur: 37, cInf: 15, focus: eyes(1) },
  { f: 72, dur: 32, cInf: 15, focus: boots(1) },
  { f: 120, cInf: 0 },
  { f: 350, dur: 40, cInf: 14, focus: boots(3) },
  { f: 420, cInf: 0 },
  { f: 540, cInf: 10, focus: eyes(5) },
  { f: 580, dur: 18, cInf: 12, focus: eyes(5) },
  { f: 660, cInf: 14 },
  { f: 730, cInf: 0 },
  { f: 930, cInf: 12, focus: eyes(6) },
  { f: 1020, cInf: 14 },
  { f: 1065, cInf: 10 },
  { f: 1090, cInf: 0 },
  { f: 1140, cInf: 16, focus: () => [0.6, 0.6, -21.6] },
  { f: 1290, cInf: 5 },
  { f: 1411, cInf: 7 },
  { f: 1560, cInf: 0 },
  { f: 1740, cInf: 8 },
  { f: 1780, cInf: 12, focus: () => [3.35, D0 + 1.6, -31.55] },
  { f: 1863, cInf: 0 },
];

export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 1740, b: 1780, kit: "cart", pos: [-3.8, D0, -38.0], s: 0.85, yaw: 0.6 },
  { a: 1411, b: 1560, kit: "plant_bushDetailed", pos: [69.65, D0, -79.4], s: 1.2, yaw: 0.4 },
];