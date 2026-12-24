export const TILE = 16;
export const MAP_W = 44;
export const MAP_H = 30;

export type LandmarkId =
  | 'square'
  | 'hypergraph'
  | 'spmv'
  | 'quorum'
  | 'broadcast'
  | 'watermark'
  | 'archive'
  | 'trail';

export type EmblemKey =
  | 'bitmovin'
  | 'unitn'
  | 'dedagroup'
  | 'kairos'
  | 'eurotech';

/** A single tile reference inside public/world/kenney_town.png (col, row). */
export type KTile = readonly [number, number];

export interface BuildingDef {
  id: LandmarkId;
  tx: number;
  ty: number;
  tiles: (KTile | null)[][];
  solid: [number, number, number, number];
  doorX: number;
  doorY: number;
  label: string;
  tag: string;
  playable?: boolean;
  emblems?: EmblemKey[];
  glows?: Array<[number, number]>;
}

export interface TileStamp {
  tx: number;
  ty: number;
  tile: KTile;
  solid?: boolean;
  landmark?: LandmarkId;
}

export interface CustomProp {
  tx: number;
  ty: number;
  col: number;
  solid?: boolean;
  lamp?: boolean;
  landmark?: LandmarkId;
}

export interface Point {
  x: number;
  y: number;
}

export interface ZoneDef {
  id: string;
  name: string;
  subtitle: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Named regions that trigger a quiet discovery banner as the camera pans into them. */
export const ZONES: ZoneDef[] = [
  {
    id: 'north-park',
    name: 'North Park',
    subtitle: 'City Run Loop · 3 Races',
    x0: 8,
    y0: 1,
    x1: 37,
    y1: 9,
  },
  {
    id: 'west-quarter',
    name: 'West Quarter',
    subtitle: 'Hypergraph Forge & Broadcast Booth',
    x0: 2,
    y0: 8,
    x1: 15,
    y1: 27,
  },
  {
    id: 'east-ridge',
    name: 'East Ridge',
    subtitle: 'GPU Compute Hall & Quorum Keep',
    x0: 28,
    y0: 8,
    x1: 41,
    y1: 27,
  },
  {
    id: 'south-plaza',
    name: 'South Courtyard',
    subtitle: 'Hackathons & Town Archive',
    x0: 13,
    y0: 20,
    x1: 31,
    y1: 28,
  },
  {
    id: 'town-square',
    name: 'Town Square',
    subtitle: 'MaiDormo Valley',
    x0: 15,
    y0: 10,
    x1: 28,
    y1: 20,
  },
];

export function getZoneAt(px: number, py: number): ZoneDef | null {
  for (const z of ZONES) {
    if (px >= z.x0 && px <= z.x1 && py >= z.y0 && py <= z.y1) return z;
  }
  return null;
}

/** Smooth rounded waypoints around the scenic North Park City Running Loop. */
export const TRAIL_LOOP: Point[] = [
  { x: 12.6, y: 3.8 },
  { x: 20.5, y: 3.5 },
  { x: 28.5, y: 3.8 },
  { x: 29.4, y: 5.5 },
  { x: 28.5, y: 7.2 },
  { x: 20.5, y: 7.4 },
  { x: 12.6, y: 7.2 },
  { x: 11.6, y: 5.5 },
];

export const FINISH_GATE = { tx: 20, ty: 3 };

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'trail',
    tx: 32,
    ty: 3,
    tiles: [
      [
        [0, 4],
        [1, 4],
        [2, 4],
      ],
      [
        [0, 5],
        [3, 5],
        [2, 5],
      ],
      [
        [0, 6],
        [1, 7],
        [3, 6],
      ],
    ],
    solid: [0, 1, 3, 2],
    doorX: 33,
    doorY: 6,
    label: 'City Run Loop',
    tag: '3 Races · Strava',
    glows: [[1.5, 2.3]],
  },
  {
    id: 'hypergraph',
    tx: 6,
    ty: 9,
    tiles: [
      [
        [4, 4],
        [7, 4],
        [5, 4],
        [6, 4],
      ],
      [
        [4, 5],
        [5, 5],
        [7, 5],
        [6, 5],
      ],
      [
        [4, 6],
        [4, 7],
        [5, 6],
        [4, 7],
      ],
      [
        [4, 6],
        [5, 6],
        [5, 7],
        [7, 6],
      ],
    ],
    solid: [0, 1, 4, 3],
    doorX: 8,
    doorY: 13,
    label: 'Hypergraph Forge',
    tag: 'dist-patoh',
    playable: true,
    emblems: ['unitn'],
    glows: [
      [1.5, 2.5],
      [3.5, 2.5],
    ],
  },
  {
    id: 'spmv',
    tx: 33,
    ty: 9,
    tiles: [
      [
        [0, 4],
        [1, 4],
        [3, 4],
        [2, 4],
      ],
      [
        [0, 5],
        [3, 5],
        [1, 5],
        [2, 5],
      ],
      [
        [4, 6],
        [4, 7],
        [4, 7],
        [7, 6],
      ],
      [
        [4, 6],
        [6, 7],
        [7, 7],
        [7, 6],
      ],
    ],
    solid: [0, 1, 4, 3],
    doorX: 35,
    doorY: 13,
    label: 'GPU Compute Hall',
    tag: 'cuda-SpMV',
    playable: true,
    glows: [
      [1.5, 2.5],
      [2.5, 2.5],
    ],
  },
  {
    id: 'broadcast',
    tx: 6,
    ty: 18,
    tiles: [
      [
        [0, 4],
        [3, 4],
        [1, 4],
        [2, 4],
      ],
      [
        [0, 5],
        [1, 5],
        [3, 5],
        [2, 5],
      ],
      [
        [0, 6],
        [1, 7],
        [0, 7],
        [3, 6],
      ],
    ],
    solid: [0, 1, 4, 2],
    doorX: 7,
    doorY: 21,
    label: 'Broadcast Booth',
    tag: 'Bitmovin · KAIROS · DASH',
    playable: true,
    emblems: ['bitmovin', 'kairos'],
    glows: [[2.5, 2.4]],
  },
  {
    id: 'quorum',
    tx: 33,
    ty: 18,
    tiles: [
      [
        [6, 8],
        [3, 8],
        [4, 8],
        [6, 8],
      ],
      [
        [6, 10],
        [7, 8],
        [5, 10],
        [6, 10],
      ],
      [
        [6, 10],
        [3, 9],
        [4, 9],
        [6, 10],
      ],
      [
        [5, 10],
        [3, 10],
        [4, 10],
        [5, 10],
      ],
    ],
    solid: [0, 1, 4, 3],
    doorX: 35,
    doorY: 22,
    label: 'Quorum Tower',
    tag: 'Akka KV',
    playable: true,
    glows: [
      [2.0, 1.2],
      [2.0, 3.2],
    ],
  },
  {
    id: 'watermark',
    tx: 15,
    ty: 22,
    tiles: [
      [
        [4, 4],
        [5, 4],
        [6, 4],
      ],
      [
        [4, 5],
        [7, 5],
        [6, 5],
      ],
      [
        [0, 6],
        [1, 7],
        [0, 7],
      ],
    ],
    solid: [0, 1, 3, 2],
    doorX: 16,
    doorY: 25,
    label: 'Hackathons',
    tag: 'EuroTech Munich · CTM 1st/11',
    emblems: ['eurotech', 'unitn'],
    glows: [[2.5, 2.4]],
  },
  {
    id: 'archive',
    tx: 25,
    ty: 22,
    tiles: [
      [
        [0, 4],
        [1, 4],
        [1, 4],
        [2, 4],
      ],
      [
        [0, 5],
        [1, 5],
        [3, 5],
        [2, 5],
      ],
      [
        [4, 7],
        [6, 7],
        [7, 7],
        [4, 7],
      ],
    ],
    solid: [0, 1, 4, 2],
    doorX: 27,
    doorY: 25,
    label: 'Town Archive',
    tag: 'CV · Work · Edu',
    emblems: ['dedagroup', 'unitn'],
    glows: [
      [0.5, 2.4],
      [3.5, 2.4],
    ],
  },
];

export const WELL = { tx: 21, ty: 13 };

export const GUIDE_NPC = {
  tx: 20,
  ty: 15,
  landmark: 'square' as LandmarkId,
  label: 'Elia',
  tag: 'About & Links',
};

export const PLAYER_SPAWN = { tx: 22, ty: 16 };

export const KENNEY_PROPS: TileStamp[] = [
  // Town Square signpost & buckets
  { tx: 23, ty: 13, tile: [11, 6], solid: true, landmark: 'square' },
  { tx: 20, ty: 14, tile: [11, 10], solid: true },
  // Forge handcart & timber logs
  { tx: 10, ty: 12, tile: [9, 4], solid: true, landmark: 'hypergraph' },
  { tx: 5, ty: 12, tile: [10, 8], solid: true },
  // Hackathons archery targets & clay pots
  { tx: 18, ty: 23, tile: [11, 7], solid: true, landmark: 'watermark' },
  { tx: 14, ty: 24, tile: [11, 8], solid: true },
  // Compute Hall fence yard
  { tx: 37, ty: 12, tile: [8, 6], solid: true },
  { tx: 38, ty: 12, tile: [10, 6], solid: true },
  // Town Archive signpost & pot
  { tx: 29, ty: 24, tile: [11, 6], solid: true, landmark: 'archive' },
  { tx: 24, ty: 24, tile: [11, 8], solid: true },
  // Running park north wooden rail + cozy center park details
  { tx: 14, ty: 2, tile: [8, 6], solid: true },
  { tx: 15, ty: 2, tile: [9, 6], solid: true },
  { tx: 16, ty: 2, tile: [10, 6], solid: true },
  { tx: 24, ty: 2, tile: [8, 6], solid: true },
  { tx: 25, ty: 2, tile: [9, 6], solid: true },
  { tx: 26, ty: 2, tile: [10, 6], solid: true },
  // Organic woodland scatter between districts
  { tx: 14, ty: 10, tile: [5, 0], solid: true },
  { tx: 29, ty: 10, tile: [5, 0], solid: true },
  { tx: 12, ty: 16, tile: [5, 1], solid: false },
  { tx: 30, ty: 16, tile: [5, 2], solid: false },
  { tx: 19, ty: 5, tile: [5, 0], solid: true },
  { tx: 22, ty: 5, tile: [5, 1], solid: false },
  { tx: 16, ty: 5, tile: [5, 2], solid: false },
  { tx: 25, ty: 5, tile: [5, 0], solid: true },
  { tx: 12, ty: 24, tile: [5, 0], solid: true },
  { tx: 31, ty: 24, tile: [5, 2], solid: false },
];

export const SINGLE_TREES: Array<{
  tx: number;
  ty: number;
  autumn?: boolean;
}> = [
  { tx: 5, ty: 4, autumn: true },
  { tx: 8, ty: 5 },
  { tx: 36, ty: 5, autumn: true },
  { tx: 13, ty: 11 },
  { tx: 29, ty: 11, autumn: true },
  { tx: 12, ty: 18, autumn: true },
  { tx: 30, ty: 19 },
  { tx: 21, ty: 23 },
  { tx: 4, ty: 23, autumn: true },
  { tx: 38, ty: 23 },
  { tx: 15, ty: 18 },
  { tx: 27, ty: 18, autumn: true },
];

export const CUSTOM_PROPS: CustomProp[] = [
  // Town Square lamps
  { tx: 17, ty: 12, col: 7, solid: true, lamp: true },
  { tx: 26, ty: 12, col: 7, solid: true, lamp: true },
  { tx: 17, ty: 18, col: 7, solid: true, lamp: true },
  { tx: 26, ty: 18, col: 7, solid: true, lamp: true },
  // Running park lamps
  { tx: 17, ty: 2, col: 7, solid: true, lamp: true },
  { tx: 23, ty: 2, col: 7, solid: true, lamp: true },
  // District wayfinder lamps
  { tx: 11, ty: 14, col: 7, solid: true, lamp: true },
  { tx: 31, ty: 14, col: 7, solid: true, lamp: true },
  { tx: 21, ty: 21, col: 7, solid: true, lamp: true },
  // Race kilometer markers along the City Running Loop
  { tx: 12, ty: 2, col: 8, solid: false, landmark: 'trail' },
  { tx: 14, ty: 5, col: 8, solid: false, landmark: 'trail' },
  { tx: 27, ty: 5, col: 8, solid: false, landmark: 'trail' },
  // Mini football pitch goals
  { tx: 5, ty: 23, col: 9, solid: false },
  { tx: 9, ty: 23, col: 10, solid: false },
];

export interface WorldMapData {
  ground: KTile[];
  canopy: (KTile | null)[];
  solid: Uint8Array;
  track: Uint8Array;
}

const hash = (x: number, y: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
};

export function createWorldMap(): WorldMapData {
  const total = MAP_W * MAP_H;
  const ground: KTile[] = new Array(total);
  const canopy: (KTile | null)[] = new Array(total).fill(null);
  const solid = new Uint8Array(total);
  const track = new Uint8Array(total);

  const idx = (x: number, y: number) => y * MAP_W + x;
  const inBounds = (x: number, y: number) =>
    x >= 0 && x < MAP_W && y >= 0 && y < MAP_H;

  const setGround = (x: number, y: number, tile: KTile) => {
    if (inBounds(x, y)) ground[idx(x, y)] = tile;
  };
  const setSolid = (x: number, y: number, v = 1) => {
    if (inBounds(x, y)) solid[idx(x, y)] = v;
  };
  const setCanopy = (x: number, y: number, tile: KTile, isSolid = true) => {
    if (!inBounds(x, y)) return;
    canopy[idx(x, y)] = tile;
    if (isSolid) setSolid(x, y, 1);
  };

  // 1) Lush meadow grass
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const r = hash(x, y);
      if (r > 0.93) setGround(x, y, [2, 0]);
      else if (r > 0.7) setGround(x, y, [1, 0]);
      else setGround(x, y, [0, 0]);
    }
  }

  // 2) Seamless 9-slice rounded City Running Loop (x=11..30, y=3..7)
  for (let x = 11; x <= 30; x++) {
    track[idx(x, 3)] = 1;
    track[idx(x, 4)] = 1;
    track[idx(x, 6)] = 1;
    track[idx(x, 7)] = 1;
  }
  for (let y = 3; y <= 7; y++) {
    track[idx(11, y)] = 1;
    track[idx(12, y)] = 1;
    track[idx(29, y)] = 1;
    track[idx(30, y)] = 1;
  }

  const hasT = (x: number, y: number) =>
    inBounds(x, y) && track[idx(x, y)] === 1;

  for (let y = 3; y <= 7; y++) {
    for (let x = 11; x <= 30; x++) {
      if (!hasT(x, y)) continue;
      const n = hasT(x, y - 1);
      const s = hasT(x, y + 1);
      const w = hasT(x - 1, y);
      const e = hasT(x + 1, y);

      if (!n && !w) setGround(x, y, [0, 1]);
      else if (!n && !e) setGround(x, y, [2, 1]);
      else if (!s && !w) setGround(x, y, [0, 3]);
      else if (!s && !e) setGround(x, y, [2, 3]);
      else if (!n) setGround(x, y, [1, 1]);
      else if (!s) setGround(x, y, [1, 3]);
      else if (!w) setGround(x, y, [0, 2]);
      else if (!e) setGround(x, y, [2, 2]);
      else {
        const nw = hasT(x - 1, y - 1);
        const ne = hasT(x + 1, y - 1);
        const sw = hasT(x - 1, y + 1);
        const se = hasT(x + 1, y + 1);
        if (!se) setGround(x, y, [5, 3]);
        else if (!sw) setGround(x, y, [6, 3]);
        else if (!ne) setGround(x, y, [4, 3]);
        else if (!nw) setGround(x, y, [3, 3]);
        else setGround(x, y, [1, 2]);
      }
    }
  }

  // 3) Town Square cobblestone plaza & district avenues
  for (let y = 12; y <= 18; y++) {
    for (let x = 18; x <= 25; x++) {
      setGround(x, y, [7, 3]);
    }
  }
  // North avenue up to City Run Park
  for (let y = 8; y <= 11; y++) {
    setGround(21, y, [7, 3]);
    setGround(22, y, [7, 3]);
  }
  // West avenue to Hypergraph Forge & Broadcast Booth
  for (let x = 8; x <= 17; x++) setGround(x, 15, [7, 3]);
  setGround(8, 14, [7, 3]);
  setGround(8, 13, [7, 3]);
  for (let y = 15; y <= 21; y++) setGround(10, y, [7, 3]);
  for (let x = 7; x <= 10; x++) setGround(x, 21, [7, 3]);

  // East avenue to GPU Compute Hall & Quorum Keep
  for (let x = 26; x <= 35; x++) setGround(x, 15, [7, 3]);
  setGround(35, 14, [7, 3]);
  setGround(35, 13, [7, 3]);
  for (let y = 15; y <= 22; y++) setGround(32, y, [7, 3]);
  for (let x = 32; x <= 35; x++) setGround(x, 22, [7, 3]);

  // South avenue to Hackathons & Town Archive
  for (let y = 19; y <= 25; y++) {
    setGround(21, y, [7, 3]);
    setGround(22, y, [7, 3]);
  }
  for (let x = 16; x <= 27; x++) setGround(x, 25, [7, 3]);

  // 4) Lush multi-tile Kenney forest perimeter (fills edges cleanly on wide displays)
  for (let y = 1; y < MAP_H - 1; y++) {
    const autW = y < 7 || y > 21;
    const baseW = autW ? 9 : 6;
    setCanopy(0, y, [baseW + 1, 1], true);
    setCanopy(1, y, [baseW + 1, 1], true);
    setCanopy(2, y, [baseW + 1, 1], true);
    setCanopy(3, y, [autW ? 3 : 4, 2], y > 2 && y < MAP_H - 2);

    const autE = y >= 9 && y <= 17;
    const baseE = autE ? 9 : 6;
    setCanopy(MAP_W - 4, y, [autE ? 3 : 4, 2], y > 2 && y < MAP_H - 2);
    setCanopy(MAP_W - 3, y, [baseE + 1, 1], true);
    setCanopy(MAP_W - 2, y, [baseE + 1, 1], true);
    setCanopy(MAP_W - 1, y, [baseE + 1, 1], true);
  }
  for (let x = 0; x < MAP_W; x++) {
    const autN = x < 7 || (x >= 17 && x <= 26) || x > 36;
    setCanopy(x, 0, [autN ? 3 : 4, 2], true);
    if (x < 9 || x > 34) setCanopy(x, 1, [autN ? 3 : 4, 2], true);

    setSolid(x, MAP_H - 1, 1);
    setSolid(x, MAP_H - 2, x < 12 || x > 31 ? 1 : 0);
    setCanopy(x, MAP_H - 1, [x % 2 === 0 ? 4 : 3, 2], true);
    if (x < 12 || x > 31) {
      setCanopy(x, MAP_H - 2, [x % 3 === 0 ? 3 : 4, 2], true);
    }
  }

  // 5) Collision footprints
  for (const b of BUILDINGS) {
    const [dx, dy, w, h] = b.solid;
    for (let y = b.ty + dy; y < b.ty + dy + h; y++) {
      for (let x = b.tx + dx; x < b.tx + dx + w; x++) {
        setSolid(x, y, 1);
      }
    }
    setSolid(b.doorX, b.doorY, 0);
  }

  setSolid(WELL.tx, WELL.ty + 1, 1);
  setSolid(GUIDE_NPC.tx, GUIDE_NPC.ty, 1);
  // Dedicated yard stands (Broadcast TV, Hackathons pennant + mmWave sensor, Archive MST board, Run windsock)
  setSolid(10, 20, 1);
  setSolid(14, 22, 1);
  setSolid(18, 22, 1);
  setSolid(29, 23, 1);
  setSolid(35, 4, 1);
  for (const t of SINGLE_TREES) setSolid(t.tx, t.ty + 1, 1);
  for (const p of KENNEY_PROPS) if (p.solid) setSolid(p.tx, p.ty, 1);
  for (const p of CUSTOM_PROPS) if (p.solid) setSolid(p.tx, p.ty, 1);

  // Guarantee spawn + immediate 4 neighbors are clear
  setSolid(PLAYER_SPAWN.tx, PLAYER_SPAWN.ty, 0);
  setSolid(PLAYER_SPAWN.tx + 1, PLAYER_SPAWN.ty, 0);
  setSolid(PLAYER_SPAWN.tx - 1, PLAYER_SPAWN.ty, 0);
  setSolid(PLAYER_SPAWN.tx, PLAYER_SPAWN.ty - 1, 0);
  setSolid(PLAYER_SPAWN.tx, PLAYER_SPAWN.ty + 1, 0);

  return { ground, canopy, solid, track };
}

export function isOnRunningTrack(
  map: WorldMapData,
  tx: number,
  ty: number,
): boolean {
  const ix = Math.round(tx);
  const iy = Math.round(ty);
  if (ix < 0 || ix >= MAP_W || iy < 0 || iy >= MAP_H) return false;
  return map.track[iy * MAP_W + ix] === 1;
}

export function findLandmarkAtTile(tx: number, ty: number): LandmarkId | null {
  for (const b of BUILDINGS) {
    const h = b.tiles.length;
    const w = b.tiles[0]?.length ?? 0;
    if (tx >= b.tx && tx < b.tx + w && ty >= b.ty && ty < b.ty + h) {
      return b.id;
    }
  }
  if (tx === GUIDE_NPC.tx && (ty === GUIDE_NPC.ty || ty === GUIDE_NPC.ty - 1)) {
    return GUIDE_NPC.landmark;
  }
  if (tx === WELL.tx && (ty === WELL.ty || ty === WELL.ty + 1)) {
    return 'square';
  }
  for (const p of KENNEY_PROPS) {
    if (p.landmark && p.tx === tx && p.ty === ty) return p.landmark;
  }
  for (const p of CUSTOM_PROPS) {
    if (p.landmark && p.tx === tx && p.ty === ty) return p.landmark;
  }
  return null;
}

export interface InteractionTarget {
  id: LandmarkId;
  label: string;
  tag: string;
  x: number;
  y: number;
  emblems?: EmblemKey[];
}

export function getInteractionTarget(
  px: number,
  py: number,
): InteractionTarget | null {
  const candidates: Array<InteractionTarget & { dist: number }> = [];

  for (const b of BUILDINGS) {
    const dist = Math.hypot(px - b.doorX, py - b.doorY);
    if (dist <= 2.4) {
      const w = b.tiles[0]?.length ?? 3;
      candidates.push({
        id: b.id,
        label: b.label,
        tag: b.tag,
        x: b.tx + w / 2,
        y: b.ty,
        emblems: b.emblems,
        dist,
      });
    }
  }

  const npcDist = Math.hypot(px - GUIDE_NPC.tx, py - GUIDE_NPC.ty);
  if (npcDist <= 2.2) {
    candidates.push({
      id: GUIDE_NPC.landmark,
      label: GUIDE_NPC.label,
      tag: GUIDE_NPC.tag,
      x: GUIDE_NPC.tx + 0.5,
      y: GUIDE_NPC.ty - 0.3,
      dist: npcDist,
    });
  }

  candidates.sort((a, b) => a.dist - b.dist);
  return candidates[0] ?? null;
}

export function getLandmarkAnchor(id: LandmarkId): Point {
  if (id === 'square') return { x: GUIDE_NPC.tx + 1, y: GUIDE_NPC.ty + 1 };
  const b = BUILDINGS.find((x) => x.id === id);
  return b
    ? { x: b.doorX, y: b.doorY }
    : { x: PLAYER_SPAWN.tx, y: PLAYER_SPAWN.ty };
}
