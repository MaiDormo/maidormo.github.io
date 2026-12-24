import { MAP_H, MAP_W, Point, WorldMapData } from './map';

const DIRS = [
  { x: 1, y: 0, cost: 1 },
  { x: -1, y: 0, cost: 1 },
  { x: 0, y: 1, cost: 1 },
  { x: 0, y: -1, cost: 1 },
  { x: 1, y: 1, cost: Math.SQRT2 },
  { x: -1, y: 1, cost: Math.SQRT2 },
  { x: 1, y: -1, cost: Math.SQRT2 },
  { x: -1, y: -1, cost: Math.SQRT2 },
];

const isFreeTile = (map: WorldMapData, x: number, y: number) =>
  x >= 0 && x < MAP_W && y >= 0 && y < MAP_H && map.solid[y * MAP_W + x] === 0;

/**
 * Check clear line-of-sight between two grid points (with a tiny clearance margin)
 * so click-to-walk can string-pull across open ground without robotic zig-zags.
 */
function hasClearLine(map: WorldMapData, a: Point, b: Point): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(2, Math.ceil(dist * 4));
  const r = 0.24;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const checks = [
      [x + 0.5 - r, y + 0.55 - r],
      [x + 0.5 + r, y + 0.55 - r],
      [x + 0.5 - r, y + 0.55 + r],
      [x + 0.5 + r, y + 0.55 + r],
    ];
    for (const [cx, cy] of checks) {
      if (!isFreeTile(map, Math.floor(cx), Math.floor(cy))) return false;
    }
  }
  return true;
}

/**
 * 8-directional A* pathfinder (no corner cutting through solid diagonals)
 * followed by line-of-sight string-pulling so the player walks in smooth,
 * direct lines instead of stair-stepping.
 */
export function findPath(
  map: WorldMapData,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
): Point[] {
  const sx = Math.max(0, Math.min(MAP_W - 1, Math.round(startX)));
  const sy = Math.max(0, Math.min(MAP_H - 1, Math.round(startY)));
  let gx = Math.max(0, Math.min(MAP_W - 1, Math.round(goalX)));
  let gy = Math.max(0, Math.min(MAP_H - 1, Math.round(goalY)));

  if (!isFreeTile(map, gx, gy)) {
    let best: Point | null = null;
    let bestD = Infinity;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (!isFreeTile(map, nx, ny)) continue;
        const d = Math.hypot(dx, dy);
        if (d < bestD) {
          bestD = d;
          best = { x: nx, y: ny };
        }
      }
    }
    if (!best) return [];
    gx = best.x;
    gy = best.y;
  }

  if (sx === gx && sy === gy) return [];

  // Direct unobstructed click: skip A* completely!
  const startPt = { x: startX, y: startY };
  const goalPt = { x: gx, y: gy };
  if (hasClearLine(map, startPt, goalPt)) {
    return [goalPt];
  }

  const total = MAP_W * MAP_H;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const inOpen = new Uint8Array(total);
  const closed = new Uint8Array(total);

  const idx = (x: number, y: number) => y * MAP_W + x;
  const h = (x: number, y: number) => Math.hypot(x - gx, y - gy);

  const startI = idx(sx, sy);
  gScore[startI] = 0;
  fScore[startI] = h(sx, sy);
  const open: number[] = [startI];
  inOpen[startI] = 1;

  while (open.length > 0) {
    let bestPos = 0;
    let cur = open[0];
    for (let i = 1; i < open.length; i++) {
      if (fScore[open[i]] < fScore[cur]) {
        cur = open[i];
        bestPos = i;
      }
    }

    if (cur === idx(gx, gy)) {
      const raw: Point[] = [];
      let c = cur;
      while (c !== -1 && c !== startI) {
        raw.push({ x: c % MAP_W, y: Math.floor(c / MAP_W) });
        c = cameFrom[c];
      }
      raw.reverse();

      // String-pulling: greedily jump to the farthest visible waypoint
      const smooth: Point[] = [];
      let anchor: Point = startPt;
      let i = 0;
      while (i < raw.length) {
        let farthest = i;
        for (let j = raw.length - 1; j > i; j--) {
          if (hasClearLine(map, anchor, raw[j])) {
            farthest = j;
            break;
          }
        }
        smooth.push(raw[farthest]);
        anchor = raw[farthest];
        i = farthest + 1;
      }
      return smooth;
    }

    open.splice(bestPos, 1);
    inOpen[cur] = 0;
    closed[cur] = 1;

    const cx = cur % MAP_W;
    const cy = Math.floor(cur / MAP_W);

    for (const d of DIRS) {
      const nx = cx + d.x;
      const ny = cy + d.y;
      if (!isFreeTile(map, nx, ny)) continue;
      // Prevent diagonal corner-cutting through solid corners
      if (
        d.x !== 0 &&
        d.y !== 0 &&
        (!isFreeTile(map, cx + d.x, cy) || !isFreeTile(map, cx, cy + d.y))
      ) {
        continue;
      }
      const ni = idx(nx, ny);
      if (closed[ni]) continue;

      const tentative = gScore[cur] + d.cost;
      if (tentative < gScore[ni]) {
        cameFrom[ni] = cur;
        gScore[ni] = tentative;
        fScore[ni] = tentative + h(nx, ny);
        if (!inOpen[ni]) {
          open.push(ni);
          inOpen[ni] = 1;
        }
      }
    }
  }

  return [];
}
