import {
  BUILDINGS,
  CUSTOM_PROPS,
  FINISH_GATE,
  GUIDE_NPC,
  InteractionTarget,
  KENNEY_PROPS,
  LandmarkId,
  MAP_H,
  MAP_W,
  Point,
  SINGLE_TREES,
  TILE,
  TRAIL_LOOP,
  WELL,
  WorldMapData,
} from './map';

export type Facing = 'down' | 'up' | 'left' | 'right';
export type LightingMode = 'auto' | 'day' | 'dusk';
export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type SeasonMode = 'auto' | Season;

export interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kickCooldown: number;
  goalFlash: number;
  goalX: number;
  goalY: number;
  goals: number;
  resetPending: boolean;
}

export const PITCH_BOUNDS = {
  minX: 5 + 11.5 / TILE,
  maxX: 9 + 3.5 / TILE,
  minY: 17 + 2.5 / TILE,
  maxY: 20 - 2.5 / TILE,
  goalMinY: 17.95,
  goalMaxY: 19.05,
  centerX: 5 + 39.5 / TILE - 0.5,
  centerY: 18.5 - 0.5,
} as const;

export function getLocalSeason(date: Date = new Date()): Season {
  const m = date.getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
}

/**
 * Compute continuous dusk factor (0 = full day, 1 = full night/dusk) from
 * local computer time, with smooth dawn (05:30–07:30) and dusk (17:30–20:00) ramps.
 */
export function getLocalDuskFactor(date: Date = new Date()): number {
  const h = date.getHours() + date.getMinutes() / 60;
  const smooth = (edge0: number, edge1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };
  if (h < 5.5 || h >= 20.0) return 1;
  if (h < 7.5) return 1 - smooth(5.5, 7.5, h);
  if (h < 17.5) return 0;
  return smooth(17.5, 20.0, h);
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = lerpChannel((a >> 16) & 255, (b >> 16) & 255, t);
  const g = lerpChannel((a >> 8) & 255, (b >> 8) & 255, t);
  const bl = lerpChannel(a & 255, b & 255, t);
  return `rgb(${r}, ${g}, ${bl})`;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  facing: Facing;
  moving: boolean;
  jogging: boolean;
  /** Phase-continuous distance traveled (in tiles) for smooth 4-frame walk cadence. */
  walkDist: number;
}

export interface WorldAssets {
  sheets: Record<Season, HTMLImageElement>;
  chars: HTMLImageElement;
}

export interface Camera {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface SmoothCamera {
  x: number;
  y: number;
  initialized: boolean;
}

interface Drawable {
  sortY: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

const WALK_CYCLE = [0, 1, 0, 2] as const;

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });

export function loadWorldAssets(): Promise<WorldAssets> {
  return Promise.all([
    loadImg('/world/kenney_town_spring.png'),
    loadImg('/world/kenney_town_summer.png'),
    loadImg('/world/kenney_town_autumn.png'),
    loadImg('/world/kenney_town_winter.png'),
    loadImg('/world/characters.png'),
  ]).then(([spring, summer, autumn, winter, chars]) => ({
    sheets: { spring, summer, autumn, winter },
    chars,
  }));
}

export function computeCamera(
  viewportW: number,
  viewportH: number,
  camState: SmoothCamera,
  player: PlayerState,
  dt: number,
  zoomOffset = 0,
  focusTarget: InteractionTarget | null = null,
): Camera {
  const worldW = MAP_W * TILE;
  const worldH = MAP_H * TILE;

  // Responsive screen-filling pixel scale (zoomed in so you explore & discover districts!)
  const baseScale = Math.max(
    3,
    Math.min(5, Math.round(Math.min(viewportW, viewportH) / 215)),
  );
  const scale = Math.max(2, Math.min(6, baseScale + zoomOffset));

  const drawW = worldW * scale;
  const drawH = worldH * scale;

  // Gentle look-ahead in movement direction + subtle framing bias toward nearby building
  let targetX = player.x + 0.5 + player.vx * 0.22;
  let targetY = player.y + 0.5 + player.vy * 0.22;
  if (focusTarget) {
    targetX = targetX * 0.72 + focusTarget.x * 0.28;
    targetY = targetY * 0.72 + (focusTarget.y + 1.4) * 0.28;
  }

  if (!camState.initialized) {
    camState.x = targetX;
    camState.y = targetY;
    camState.initialized = true;
  } else if (dt > 0) {
    // Smooth, cinematic camera pan as you walk into new areas
    const alpha = 1 - Math.exp(-5.5 * dt);
    camState.x += (targetX - camState.x) * alpha;
    camState.y += (targetY - camState.y) * alpha;
  }

  let offsetX: number;
  let offsetY: number;

  if (drawW <= viewportW) {
    offsetX = Math.round((viewportW - drawW) / 2);
  } else {
    const desired = viewportW / 2 - camState.x * TILE * scale;
    offsetX = Math.round(Math.max(viewportW - drawW, Math.min(0, desired)));
  }

  if (drawH <= viewportH) {
    offsetY = Math.round((viewportH - drawH) / 2);
  } else {
    const desired = viewportH / 2 - camState.y * TILE * scale;
    offsetY = Math.round(Math.max(viewportH - drawH, Math.min(0, desired)));
  }

  return { scale, offsetX, offsetY };
}

function sampleTrailLoop(t: number): { x: number; y: number; dx: number } {
  const n = TRAIL_LOOP.length;
  const pos = ((t % n) + n) % n;
  const i = Math.floor(pos);
  const f = pos - i;
  const a = TRAIL_LOOP[i];
  const b = TRAIL_LOOP[(i + 1) % n];
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    dx: b.x - a.x,
  };
}

function drawKTile(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  col: number,
  row: number,
  dx: number,
  dy: number,
) {
  ctx.drawImage(sheet, col * TILE, row * TILE, TILE, TILE, dx, dy, TILE, TILE);
}

function drawChar(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  col: number,
  row: number,
  x: number,
  y: number,
  flipX = false,
) {
  if (flipX) {
    ctx.save();
    ctx.translate(x + TILE, y);
    ctx.scale(-1, 1);
    ctx.drawImage(sheet, col * TILE, row * TILE, TILE, TILE, 0, 0, TILE, TILE);
    ctx.restore();
  } else {
    ctx.drawImage(sheet, col * TILE, row * TILE, TILE, TILE, x, y, TILE, TILE);
  }
}

const PITCH_TURF: Record<Season, [string, string]> = {
  spring: ['#7fa868', '#8ab472'],
  summer: ['#8ba870', '#96b479'],
  autumn: ['#949a67', '#9fa471'],
  winter: ['#a8bab3', '#b4c5be'],
};

const SEASON_BACKDROP: Record<Season, string> = {
  spring: '#628a58',
  summer: '#6a8559',
  autumn: '#8f4726',
  winter: '#5d7375',
};

const SEASON_SUN_RGB: Record<Season, string> = {
  spring: '255, 248, 232',
  summer: '255, 244, 212',
  autumn: '255, 224, 178',
  winter: '230, 242, 255',
};

/** Cached 1x terrain canvas (per season) eliminates sub-pixel tile seam hairlines! */
let terrainCanvas: HTMLCanvasElement | null = null;
let terrainSeason: Season | null = null;

function ensureTerrainBuffer(
  map: WorldMapData,
  sheet: HTMLImageElement,
  season: Season,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const worldW = MAP_W * TILE;
  const worldH = MAP_H * TILE;
  if (
    terrainCanvas &&
    terrainCanvas.width === worldW &&
    terrainCanvas.height === worldH &&
    terrainSeason === season
  ) {
    return terrainCanvas;
  }
  terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = worldW;
  terrainCanvas.height = worldH;
  terrainSeason = season;
  const tctx = terrainCanvas.getContext('2d');
  if (!tctx) return null;
  tctx.imageSmoothingEnabled = false;

  // Base Kenney ground layer
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const [col, row] = map.ground[y * MAP_W + x];
      drawKTile(tctx, sheet, col, row, x * TILE, y * TILE);
    }
  }

  // Curved white lane dashes along the rounded North Park City Running Loop
  tctx.save();
  tctx.strokeStyle = 'rgba(248, 244, 234, 0.72)';
  tctx.lineWidth = 1;
  tctx.setLineDash([4, 4]);
  const r = 14;
  const x0 = 11.75 * TILE;
  const y0 = 3.75 * TILE;
  const x1 = 30.25 * TILE;
  const y1 = 7.25 * TILE;
  tctx.beginPath();
  tctx.moveTo(x0 + r, y0);
  tctx.lineTo(x1 - r, y0);
  tctx.quadraticCurveTo(x1, y0, x1, y0 + r);
  tctx.lineTo(x1, y1 - r);
  tctx.quadraticCurveTo(x1, y1, x1 - r, y1);
  tctx.lineTo(x0 + r, y1);
  tctx.quadraticCurveTo(x0, y1, x0, y1 - r);
  tctx.lineTo(x0, y0 + r);
  tctx.quadraticCurveTo(x0, y0, x0 + r, y0);
  tctx.stroke();
  tctx.restore();

  // Checkered START/FINISH line across the north running straight
  const fx = FINISH_GATE.tx * TILE;
  const fy = FINISH_GATE.ty * TILE + 2;
  for (let row = 0; row < 14; row++) {
    for (let col = 0; col < 2; col++) {
      tctx.fillStyle = (row + col) % 2 === 0 ? '#f8f4ea' : '#33212d';
      tctx.fillRect(fx + 6 + col * 2, fy + row * 2, 2, 2);
    }
  }

  // Mini football pitch below Broadcast Booth with season-matched mown turf stripes
  const [turfA, turfB] = PITCH_TURF[season];
  for (let y = 17; y <= 19; y++) {
    for (let x = 5; x <= 9; x++) {
      tctx.fillStyle = x % 2 === 0 ? turfA : turfB;
      tctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
  tctx.save();
  tctx.strokeStyle = 'rgba(248, 244, 234, 0.88)';
  tctx.lineWidth = 1;
  // Touchlines aligned flush with left goal post (x=5*16+11) and right goal post (x=9*16+3)
  tctx.strokeRect(5 * TILE + 11.5, 17 * TILE + 2.5, 56, 3 * TILE - 5);
  tctx.beginPath();
  tctx.moveTo(5 * TILE + 39.5, 17 * TILE + 2.5);
  tctx.lineTo(5 * TILE + 39.5, 20 * TILE - 2.5);
  tctx.stroke();
  tctx.beginPath();
  tctx.arc(5 * TILE + 39.5, 18.5 * TILE, 6, 0, Math.PI * 2);
  tctx.stroke();
  tctx.restore();

  // Dense forest canopy perimeter layer
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const tile = map.canopy[y * MAP_W + x];
      if (tile) {
        drawKTile(tctx, sheet, tile[0], tile[1], x * TILE, y * TILE);
      }
    }
  }

  return terrainCanvas;
}

/** Lazy offscreen canvas for true multiplicative Dusk lighting (zero murky overlay!). */
let lightCanvas: HTMLCanvasElement | null = null;
let lightCtx: CanvasRenderingContext2D | null = null;

function ensureLightBuffer(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = MAP_W * TILE;
    lightCanvas.height = MAP_H * TILE;
    lightCtx = lightCanvas.getContext('2d');
  } else if (
    lightCanvas.width !== MAP_W * TILE ||
    lightCanvas.height !== MAP_H * TILE
  ) {
    lightCanvas.width = MAP_W * TILE;
    lightCanvas.height = MAP_H * TILE;
  }
  return lightCtx ? { canvas: lightCanvas, ctx: lightCtx } : null;
}

function punchLight(
  lctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  strength = 0.92,
) {
  const g = lctx.createRadialGradient(x, y, 2, x, y, radius);
  g.addColorStop(0, `rgba(255, 255, 255, ${strength})`);
  g.addColorStop(0.55, `rgba(255, 255, 255, ${strength * 0.45})`);
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  lctx.fillStyle = g;
  lctx.beginPath();
  lctx.arc(x, y, radius, 0, Math.PI * 2);
  lctx.fill();
}

function drawAdditiveHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number,
  rgb = '255, 194, 108',
) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, radius);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(0.5, `rgba(${rgb}, ${alpha * 0.35})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  map: WorldMapData,
  assets: WorldAssets,
  player: PlayerState,
  ball: BallState,
  camera: Camera,
  time: number,
  duskFactor: number,
  season: Season,
  activeTarget: InteractionTarget | null,
  hoveredLandmark: LandmarkId | null,
  clickTarget: Point | null,
) {
  const dusk = Math.max(0, Math.min(1, duskFactor));
  const day = 1 - dusk;
  const tileSheet = assets.sheets[season];
  ctx.imageSmoothingEnabled = false;

  // Outside backdrop matches each season's forest edge / twilight mood
  ctx.fillStyle = lerpHex(SEASON_BACKDROP[season], '#1f2235', dusk);
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(camera.offsetX, camera.offsetY);
  ctx.scale(camera.scale, camera.scale);

  const worldW = MAP_W * TILE;
  const worldH = MAP_H * TILE;

  // 1) Blit cached seamless 1x terrain + forest canopy in a single draw (zero tile seams!)
  const terrain = ensureTerrainBuffer(map, tileSheet, season);
  if (terrain) {
    ctx.drawImage(terrain, 0, 0);
  }

  // 3 tiny festive race pennants strung beside the finish line (nod to 3 races completed)
  const fx = FINISH_GATE.tx * TILE;
  const fy = FINISH_GATE.ty * TILE + 2;
  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const px = fx - 14 + rIdx * 18;
    const py = fy - 12;
    const sway = Math.round(Math.sin(time * 5 + rIdx * 1.4));
    ctx.fillStyle = '#33212d';
    ctx.fillRect(px, py, 1, 9);
    ctx.fillStyle = rIdx === 1 ? '#e8b85c' : '#c2470b';
    ctx.fillRect(px + 1, py + (sway > 0 ? 0 : 1), 5, 3);
  }

  // Subtle target ring on ground when click-to-walking
  if (clickTarget) {
    const pulse = 3.5 + Math.sin(time * 7) * 1.2;
    ctx.save();
    ctx.strokeStyle = '#c2470b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(
      (clickTarget.x + 0.5) * TILE,
      (clickTarget.y + 0.7) * TILE,
      pulse,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.restore();
  }

  // Exact-footprint subtle contact shadows under each building (no detached floating slabs!)
  ctx.fillStyle = `rgba(38, 26, 38, ${(0.16 + dusk * 0.19).toFixed(2)})`;
  for (const b of BUILDINGS) {
    const h = b.tiles.length;
    const w = b.tiles[0]?.length ?? 3;
    ctx.fillRect(b.tx * TILE + 2, (b.ty + h) * TILE - 1, w * TILE - 2, 4);
  }

  // Subtle footstep dust puff when jogging on the running track
  if (player.moving && player.jogging) {
    const puff = Math.floor(time * 9) % 3;
    ctx.fillStyle = 'rgba(248, 244, 234, 0.72)';
    const bx = player.x * TILE + 7 - puff * 2;
    const by = player.y * TILE + 14;
    ctx.fillRect(Math.round(bx), Math.round(by), 2, 2);
  }

  // 3) Y-sorted interactive entities layer
  const items: Drawable[] = [];

  for (const b of BUILDINGS) {
    const h = b.tiles.length;
    const w = b.tiles[0]?.length ?? 3;
    items.push({
      sortY: b.ty + h - 0.1,
      draw: (c) => {
        for (let rIdx = 0; rIdx < h; rIdx++) {
          for (let cIdx = 0; cIdx < w; cIdx++) {
            const tile = b.tiles[rIdx][cIdx];
            if (tile) {
              drawKTile(
                c,
                tileSheet,
                tile[0],
                tile[1],
                (b.tx + cIdx) * TILE,
                (b.ty + rIdx) * TILE,
              );
            }
          }
        }
        // --- Bespoke living pixel micro-animations tailored to every building ---
        const bx = b.tx * TILE;
        const by = b.ty * TILE;

        if (b.id === 'hpc') {
          // Chimney smoke + glowing 4-GPU hypergraph plaque (left wall) + sweeping sparse-matrix board (right wall) + cluster LEDs
          const baseX = (b.tx + 1.5) * TILE;
          const baseY = by + 1;
          for (let k = 0; k < 3; k++) {
            const p = (time * 0.45 + k * 0.33) % 1;
            const sx = baseX + Math.sin(time * 1.3 + k * 2) * 2 + p * 4;
            const sy = baseY - p * 14;
            const sz = 2 + Math.floor(p * 2.5);
            c.fillStyle = `rgba(248, 244, 234, ${(1 - p) * (0.76 - dusk * 0.26)})`;
            c.fillRect(Math.round(sx), Math.round(sy), sz, sz);
          }
          // Left stone wall: 4-GPU hypergraph cut emblem
          const gx = bx + 3;
          const gy = by + 49;
          c.fillStyle = '#33212d';
          c.fillRect(gx, gy, 11, 10);
          c.fillStyle = '#f6f3ec';
          c.fillRect(gx + 1, gy + 1, 9, 8);
          const cutOn = Math.floor(time * 2) % 2 === 0;
          c.fillStyle = cutOn ? '#c2470b' : '#99a684';
          c.fillRect(gx + 3, gy + 4, 5, 1);
          c.fillStyle = '#171512';
          c.fillRect(gx + 2, gy + 2, 2, 2);
          c.fillStyle = '#c2470b';
          c.fillRect(gx + 7, gy + 2, 2, 2);
          c.fillStyle = '#52684d';
          c.fillRect(gx + 2, gy + 6, 2, 2);
          c.fillStyle = '#5e7480';
          c.fillRect(gx + 7, gy + 6, 2, 2);
          // Right stone wall: animated sparse-matrix panel with sweeping orange warp scanline
          const mx = bx + 50;
          const my = by + 49;
          c.fillStyle = '#33212d';
          c.fillRect(mx, my, 11, 11);
          c.fillStyle = '#f6f3ec';
          c.fillRect(mx + 1, my + 1, 9, 9);
          const scanRow = Math.floor(time * 4) % 4;
          for (let r = 0; r < 4; r++) {
            const active = r === scanRow;
            c.fillStyle = active ? '#c2470b' : '#33212d';
            c.fillRect(mx + 1 + r * 2, my + 1 + r * 2, 2, 2);
            if (r === 2) {
              c.fillRect(mx + 1, my + 5, 9, 1);
            }
          }
          // Blinking GPU cluster status LEDs along the eave
          for (let led = 0; led < 4; led++) {
            const lit = Math.floor(time * 5 + led) % 3 !== 0;
            c.fillStyle = lit ? '#e56527' : '#33212d';
            c.fillRect(bx + 10 + led * 12, by + 31, 2, 2);
          }
        }

        if (b.id === 'broadcast') {
          // Outdoor live pixel TV billboard + broadcast antenna cleanly on tile (10,20) — zero prop overlap!
          const tvx = bx + 65;
          const tvy = by + 29;
          // Broadcast antenna mast rising cleanly from top-right of TV bezel (well clear of building label!)
          const ax = tvx + 12;
          const ay = tvy;
          c.fillStyle = '#33212d';
          c.fillRect(ax, ay - 9, 2, 9);
          c.fillStyle = Math.floor(time * 3) % 2 === 0 ? '#e56527' : '#f8f4ea';
          c.fillRect(ax, ay - 10, 2, 2);
          for (let wv = 0; wv < 2; wv++) {
            const prog = (time * 0.9 + wv * 0.5) % 1;
            const rad = 3 + prog * 10;
            c.save();
            c.strokeStyle = `rgba(194, 71, 11, ${(1 - prog) * 0.85})`;
            c.lineWidth = 1;
            c.beginPath();
            c.arc(ax + 1, ay - 9, rad, -Math.PI * 0.85, -Math.PI * 0.15);
            c.stroke();
            c.restore();
          }
          // Grounded contact shadow + wooden post + crisp TV bezel
          c.fillStyle = 'rgba(51, 33, 45, 0.25)';
          c.fillRect(tvx + 3, tvy + 17, 10, 2);
          c.fillStyle = '#33212d';
          c.fillRect(tvx + 6, tvy + 12, 4, 6);
          c.fillStyle = '#946947';
          c.fillRect(tvx + 7, tvy + 13, 2, 4);
          c.fillStyle = '#33212d';
          c.fillRect(tvx, tvy, 16, 13);
          c.fillStyle = '#628357';
          c.fillRect(tvx + 2, tvy + 2, 12, 9);
          c.fillStyle = '#f8f4ea';
          c.fillRect(tvx + 7, tvy + 2, 1, 9);
          const sBallX =
            tvx + 3 + Math.round(((Math.sin(time * 2.2) + 1) / 2) * 9);
          const sBallY = tvy + 4 + Math.round(Math.cos(time * 3.1) * 2.5);
          c.fillStyle = '#f8f4ea';
          c.fillRect(sBallX, sBallY, 2, 2);
          c.fillStyle = '#c2470b';
          c.fillRect(tvx + 3, tvy + 3, 2, 1);
          const bars = 1 + (Math.floor(time * 1.2) % 3);
          for (let bi = 0; bi < bars; bi++) {
            c.fillStyle = '#f8f4ea';
            c.fillRect(tvx + 9 + bi * 2, tvy + 9 - bi, 1, bi + 1);
          }
        }

        if (b.id === 'quorum') {
          // Orbiting 5-node consistent-hash ring + live quorum heartbeat pulses
          const cx = (b.tx + 2) * TILE;
          const cy = by + 8;
          const pulseActive = Math.sin(time * 2.5) > 0.35;
          for (let k = 0; k < 5; k++) {
            const ang = time * 1.15 + (k * Math.PI * 2) / 5;
            const nx = cx + Math.cos(ang) * 22;
            const ny = cy + Math.sin(ang) * 6;
            if (pulseActive && k < 3) {
              c.save();
              c.strokeStyle = 'rgba(242, 153, 74, 0.55)';
              c.lineWidth = 0.8;
              c.beginPath();
              c.moveTo(cx, cy);
              c.lineTo(nx, ny);
              c.stroke();
              c.restore();
            }
            c.fillStyle = k === 0 ? '#c2470b' : '#33212d';
            c.fillRect(Math.round(nx) - 1, Math.round(ny) - 1, 3, 3);
            c.fillStyle = k === 0 ? '#f8f4ea' : '#f2994a';
            c.fillRect(Math.round(nx), Math.round(ny), 1, 1);
          }
        }

        if (b.id === 'watermark') {
          // Gold 1st-place pennant stand on clear left yard (tile 14,22 — clear of label & clay pot!)
          const fx = bx - 11;
          const fy = by + 2;
          c.fillStyle = 'rgba(51, 33, 45, 0.25)';
          c.fillRect(fx - 2, fy + 11, 6, 2);
          c.fillStyle = '#33212d';
          c.fillRect(fx, fy, 2, 12);
          const wave = Math.round(Math.sin(time * 6));
          c.fillStyle = '#e8b85c';
          c.fillRect(fx + 2, fy, 6, 4);
          c.fillStyle = '#c2470b';
          c.fillRect(fx + 6, fy + 1 + (wave > 0 ? 1 : 0), 3, 2);

          // Gentle mmWave radar sensor post on clear tile (18,22) — cleanly above archery target at (18,23)!
          const rx = bx + 55;
          const ry = by + 7;
          c.fillStyle = 'rgba(51, 33, 45, 0.25)';
          c.fillRect(rx - 2, ry + 7, 6, 2);
          c.fillStyle = '#33212d';
          c.fillRect(rx, ry, 2, 8);
          c.fillStyle = '#8ea6b5';
          c.fillRect(rx, ry - 1, 2, 2);
          const rProg = (time * 0.7) % 1;
          c.save();
          c.strokeStyle = `rgba(142, 166, 181, ${(1 - rProg) * 0.85})`;
          c.lineWidth = 1;
          c.beginPath();
          c.arc(rx + 1, ry, 2 + rProg * 10, -Math.PI * 0.9, -Math.PI * 0.1);
          c.stroke();
          c.restore();
        }

        if (b.id === 'trail') {
          // Fluttering orange/white race windsock on clear yard pole right beside Runners' Kiosk!
          const fx = bx + 52;
          const fy = by + 20;
          c.fillStyle = 'rgba(51, 33, 45, 0.25)';
          c.fillRect(fx - 2, fy + 14, 6, 2);
          c.fillStyle = '#33212d';
          c.fillRect(fx, fy, 2, 15);
          const flutter = Math.sin(time * 7) > 0 ? 0 : 1;
          c.fillStyle = '#c2470b';
          c.fillRect(fx + 2, fy, 4, 3);
          c.fillStyle = '#f8f4ea';
          c.fillRect(fx + 6, fy + flutter, 2, 2);
          c.fillStyle = '#c2470b';
          c.fillRect(fx + 8, fy + flutter, 2, 2);
        }
      },
    });
  }

  // Wishing Well centerpiece in Town Square
  items.push({
    sortY: WELL.ty + 1.85,
    draw: (c) => {
      drawKTile(c, tileSheet, 8, 7, WELL.tx * TILE, WELL.ty * TILE);
      drawKTile(c, tileSheet, 8, 8, WELL.tx * TILE, (WELL.ty + 1) * TILE);
    },
  });

  // Single tall cypress trees
  for (const t of SINGLE_TREES) {
    const col = t.autumn ? 3 : 4;
    items.push({
      sortY: t.ty + 1.85,
      draw: (c) => {
        drawKTile(c, tileSheet, col, 0, t.tx * TILE, t.ty * TILE);
        drawKTile(c, tileSheet, col, 1, t.tx * TILE, (t.ty + 1) * TILE);
      },
    });
  }

  // Kenney props
  for (const p of KENNEY_PROPS) {
    items.push({
      sortY: p.solid ? p.ty + 0.8 : p.ty + 0.1,
      draw: (c) => {
        drawKTile(c, tileSheet, p.tile[0], p.tile[1], p.tx * TILE, p.ty * TILE);
      },
    });
  }

  // Custom Kenney-outlined props (lamps, km markers, pitch goals)
  for (const p of CUSTOM_PROPS) {
    items.push({
      sortY: p.solid ? p.ty + 0.85 : p.ty + 0.2,
      draw: (c) => {
        drawChar(c, assets.chars, p.col, 1, p.tx * TILE, p.ty * TILE);
      },
    });
  }

  // Kickable football on the KAIROS mini-pitch
  items.push({
    sortY: ball.y + 0.35,
    draw: (c) => {
      drawChar(c, assets.chars, 5, 1, ball.x * TILE, ball.y * TILE);
    },
  });

  // Animated city runner jogging smoothly around the rounded oval track!
  const runner = sampleTrailLoop(time * 1.55);
  const runnerStep = WALK_CYCLE[Math.floor(time * 8) % 4];
  items.push({
    sortY: runner.y + 0.9,
    draw: (c) => {
      drawChar(
        c,
        assets.chars,
        2 + runnerStep,
        1,
        runner.x * TILE,
        runner.y * TILE,
        runner.dx < -0.01,
      );
    },
  });

  // Friendly Guide NPC in Town Square
  const npcPhase = Math.floor(time * 1.5) % 2;
  items.push({
    sortY: GUIDE_NPC.ty + 0.9,
    draw: (c) => {
      drawChar(
        c,
        assets.chars,
        npcPhase,
        1,
        GUIDE_NPC.tx * TILE,
        GUIDE_NPC.ty * TILE,
      );
    },
  });

  // Player sprite — smooth sub-pixel position + phase-continuous 4-frame stride!
  let baseCol = 0;
  let flipX = false;
  if (player.facing === 'up') baseCol = 3;
  else if (player.facing === 'right') baseCol = 6;
  else if (player.facing === 'left') {
    baseCol = 6;
    flipX = true;
  }
  const strideFrame = player.moving
    ? WALK_CYCLE[Math.floor(player.walkDist * 2.8) % 4]
    : 0;

  items.push({
    sortY: player.y + 0.95,
    draw: (c) => {
      drawChar(
        c,
        assets.chars,
        baseCol + strideFrame,
        0,
        player.x * TILE,
        player.y * TILE,
        flipX,
      );
    },
  });

  items.sort((a, b) => a.sortY - b.sortY);
  for (const it of items) it.draw(ctx);

  // Subtle pixel confetti + GOAL badge when you knock the football into either goal
  if (ball.goalFlash > 0) {
    const p = 1 - ball.goalFlash / 1.6;
    const gx = ball.goalX * TILE;
    const gy = ball.goalY * TILE;
    const colors = ['#c2470b', '#e8b85c', '#f8f4ea', '#8ea6b5'];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.2;
      const dist = 3 + p * 18;
      const px = gx + Math.cos(ang) * dist;
      const py = gy + Math.sin(ang) * dist - p * 4;
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
    }
    ctx.globalAlpha = Math.min(1, ball.goalFlash * 1.6);
    const labelX = Math.round((PITCH_BOUNDS.centerX + 0.5) * TILE);
    const labelY = Math.round(17 * TILE - 3 - p * 6);
    const txt = `GOAL · ${ball.goals}`;
    ctx.font = '700 6px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = Math.ceil(ctx.measureText(txt).width) + 6;
    ctx.fillStyle = '#c2470b';
    ctx.fillRect(labelX - tw / 2, labelY - 5, tw, 10);
    ctx.strokeStyle = '#33212d';
    ctx.lineWidth = 0.75;
    ctx.strokeRect(labelX - tw / 2 + 0.4, labelY - 4.6, tw - 0.8, 9.2);
    ctx.fillStyle = '#f8f4ea';
    ctx.fillText(txt, labelX, labelY + 0.3);
    ctx.globalAlpha = 1;
  }

  // 4) True Atmospheric Lighting Pass
  if (day > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sun = ctx.createLinearGradient(0, 0, worldW * 0.75, worldH * 0.75);
    const sunRgb = SEASON_SUN_RGB[season];
    sun.addColorStop(0, `rgba(${sunRgb}, ${(0.14 * day).toFixed(3)})`);
    sun.addColorStop(0.55, `rgba(${sunRgb}, ${(0.04 * day).toFixed(3)})`);
    sun.addColorStop(1, `rgba(${sunRgb}, 0)`);
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, worldW, worldH);
    ctx.restore();
  }

  if (dusk > 0.02) {
    const buf = ensureLightBuffer();
    if (buf) {
      const { canvas: lc, ctx: lctx } = buf;
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, worldW, worldH);
      lctx.fillStyle = lerpHex('#ffffff', '#363b66', dusk);
      lctx.fillRect(0, 0, worldW, worldH);

      lctx.globalCompositeOperation = 'destination-out';
      const pulse = 1 + Math.sin(time * 2.6) * 0.05;

      for (const p of CUSTOM_PROPS) {
        if (p.lamp) {
          punchLight(lctx, p.tx * TILE + 8, p.ty * TILE + 6, 56 * pulse, 0.95);
        }
      }
      for (const b of BUILDINGS) {
        for (const [gx, gy] of b.glows ?? []) {
          punchLight(
            lctx,
            (b.tx + gx) * TILE,
            (b.ty + gy) * TILE,
            38 * pulse,
            0.85,
          );
        }
      }
      punchLight(
        lctx,
        (player.x + 0.5) * TILE,
        (player.y + 0.5) * TILE,
        42,
        0.7,
      );

      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(lc, 0, 0);
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of CUSTOM_PROPS) {
        if (p.lamp) {
          drawAdditiveHalo(
            ctx,
            p.tx * TILE + 8,
            p.ty * TILE + 5,
            34 * pulse,
            0.34 * dusk,
          );
        }
      }
      for (const b of BUILDINGS) {
        for (const [gx, gy] of b.glows ?? []) {
          drawAdditiveHalo(
            ctx,
            (b.tx + gx) * TILE,
            (b.ty + gy) * TILE,
            24 * pulse,
            0.24 * dusk,
            '245, 160, 74',
          );
        }
      }
      for (let i = 0; i < 12; i++) {
        const lx = (time * (3.5 + i * 0.7) + i * 91) % worldW;
        const ly =
          (i * 39 + Math.sin(time * 0.9 + i * 1.4) * 14 + time * 1.5) % worldH;
        const flick = (0.4 + 0.6 * Math.sin(time * 3.4 + i * 2.1)) * dusk;
        drawAdditiveHalo(ctx, lx, ly, 8, flick * 0.45, '255, 224, 128');
        ctx.fillStyle = `rgba(255, 238, 168, ${flick.toFixed(2)})`;
        ctx.fillRect(Math.round(lx), Math.round(ly), 1.5, 1.5);
      }
      ctx.restore();
    }
  }

  // 5) Clean, minimal floating landmark labels (100% cohesive — no mixel logo stickers!)
  ctx.font = '600 5.8px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const b of BUILDINGS) {
    const w = b.tiles[0]?.length ?? 3;
    const cx = Math.round((b.tx + w / 2) * TILE);
    const cy = Math.round(b.ty * TILE - 7);
    const active = activeTarget?.id === b.id || hoveredLandmark === b.id;
    const text = b.playable ? `${b.label} ★` : b.label;
    const tw = Math.ceil(ctx.measureText(text).width);
    const pw = tw + 6;
    const ph = 9;
    const rx = cx - Math.floor(pw / 2);
    const ry = cy - Math.floor(ph / 2);

    ctx.fillStyle = active ? '#c2470b' : 'rgba(246, 243, 236, 0.94)';
    ctx.fillRect(rx, ry, pw, ph);
    ctx.strokeStyle = active ? '#33212d' : '#746b60';
    ctx.lineWidth = 0.75;
    ctx.strokeRect(rx + 0.4, ry + 0.4, pw - 0.8, ph - 0.8);

    ctx.fillStyle = active ? '#f8f4ea' : '#231f1b';
    ctx.fillText(text, cx, cy + 0.3);
  }

  // Bouncing `!` bubble over nearest interactable landmark/NPC
  if (activeTarget) {
    const bob = Math.round(Math.sin(time * 5.2) * 2);
    const bx = Math.round(activeTarget.x * TILE - 8);
    const by = Math.round(activeTarget.y * TILE - 20 + bob);
    drawChar(ctx, assets.chars, 6, 1, bx, by);
  }

  ctx.restore();

  // 6) Parallax World-Anchored Seasonal Weather Pass (moves naturally with camera pan!)
  ctx.save();
  const wrap = (v: number, max: number) => ((v % max) + max) % max;
  const DEPTHS = [0.75, 1.0, 1.25] as const;

  if (season === 'winter') {
    const count = 42;
    for (let i = 0; i < count; i++) {
      const depth = DEPTHS[i % 3];
      const speedY = (20 + (i % 5) * 6) * depth;
      const sway =
        Math.sin(time * (0.8 + (i % 3) * 0.25) + i * 2.1) * 22 * depth;
      const x = Math.round(
        wrap(
          i * 97.3 + time * 11 * depth + sway + camera.offsetX * depth,
          width,
        ),
      );
      const y = Math.round(
        wrap(i * 63.7 + time * speedY + camera.offsetY * depth, height),
      );
      const sz = depth > 1.1 ? 4 : depth > 0.9 ? 3 : 2;
      ctx.fillStyle = `rgba(51, 33, 45, ${(0.18 * depth).toFixed(2)})`;
      ctx.fillRect(x + 1, y + 1, sz, sz);
      ctx.fillStyle =
        depth > 1.1 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(248, 250, 252, 0.82)';
      ctx.fillRect(x, y, sz, sz);
    }
  } else if (season === 'spring') {
    const count = 32;
    for (let i = 0; i < count; i++) {
      const depth = DEPTHS[i % 3];
      const speedY = (18 + (i % 4) * 6) * depth;
      const sway = Math.sin(time * 1.3 + i * 1.7) * 28 * depth;
      const x = Math.round(
        wrap(
          i * 113.1 + time * 22 * depth + sway + camera.offsetX * depth,
          width,
        ),
      );
      const y = Math.round(
        wrap(i * 71.3 + time * speedY + camera.offsetY * depth, height),
      );
      const flip = Math.sin(time * 3.5 + i) > 0;
      const pw = flip ? Math.round(4 * depth) : Math.round(3 * depth);
      const ph = flip ? Math.round(2.5 * depth) : Math.round(3.5 * depth);
      ctx.fillStyle = 'rgba(51, 33, 45, 0.18)';
      ctx.fillRect(x + 1, y + 1, pw, ph);
      ctx.fillStyle = i % 3 === 0 ? '#fff5f2' : '#f4b2be';
      ctx.fillRect(x, y, pw, ph);
    }
  } else if (season === 'autumn') {
    const count = 36;
    const leafColors = ['#c2470b', '#e07028', '#e8b85c', '#9e3b14'];
    for (let i = 0; i < count; i++) {
      const depth = DEPTHS[i % 3];
      const speedY = (22 + (i % 4) * 7) * depth;
      const sway = Math.sin(time * 1.5 + i * 1.9) * 32 * depth;
      const x = Math.round(
        wrap(
          i * 107.7 + time * 26 * depth + sway + camera.offsetX * depth,
          width,
        ),
      );
      const y = Math.round(
        wrap(i * 67.1 + time * speedY + camera.offsetY * depth, height),
      );
      const flip = Math.sin(time * 4 + i) > 0;
      const lw = flip ? Math.round(5 * depth) : Math.round(3.5 * depth);
      const lh = flip ? Math.round(3.5 * depth) : Math.round(4.5 * depth);
      ctx.fillStyle = 'rgba(51, 33, 45, 0.24)';
      ctx.fillRect(x + 1, y + 1, lw, lh);
      ctx.fillStyle = leafColors[i % leafColors.length];
      ctx.fillRect(x, y, lw, lh);
    }
  } else {
    // Summer: warm world-anchored sunlit motes / bright dusk fireflies
    const count = 26;
    for (let i = 0; i < count; i++) {
      const depth = DEPTHS[i % 3];
      const x = Math.round(
        wrap(
          i * 127.3 +
            time * (10 + (i % 4) * 3) * depth +
            camera.offsetX * depth,
          width,
        ),
      );
      const y = Math.round(
        wrap(
          i * 83.1 +
            Math.sin(time * 1.0 + i * 1.5) * 22 * depth +
            time * 5 * depth +
            camera.offsetY * depth,
          height,
        ),
      );
      const pulse = 0.45 + 0.55 * Math.sin(time * 2.8 + i * 2.1);
      const sz = depth > 1.1 ? 4 : 3;
      ctx.fillStyle =
        dusk > 0.4
          ? `rgba(255, 232, 130, ${(pulse * 0.92).toFixed(2)})`
          : `rgba(255, 245, 200, ${(pulse * 0.8).toFixed(2)})`;
      ctx.fillRect(x, y, sz, sz);
    }
  }
  ctx.restore();
}
