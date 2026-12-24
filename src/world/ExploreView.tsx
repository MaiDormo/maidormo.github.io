import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Config } from '../types';
import {
  BUILDINGS,
  createWorldMap,
  EmblemKey,
  findLandmarkAtTile,
  getInteractionTarget,
  getLandmarkAnchor,
  getZoneAt,
  InteractionTarget,
  isOnRunningTrack,
  LandmarkId,
  MAP_H,
  MAP_W,
  PLAYER_SPAWN,
  Point,
  TILE,
  ZoneDef,
} from './map';
import { findPath } from './pathfind';
import {
  BallState,
  computeCamera,
  getLocalDuskFactor,
  getLocalSeason,
  LightingMode,
  loadWorldAssets,
  PITCH_BOUNDS,
  PlayerState,
  renderWorld,
  Season,
  SeasonMode,
  SmoothCamera,
  WorldAssets,
} from './renderer';
import { LandmarkDialog } from './LandmarkDialog';

interface ExploreViewProps {
  config: Config;
  onSwitchToRead: () => void;
  onOpenPalette: () => void;
}

const WALK_SPEED = 5.4;
const JOG_SPEED = 7.4;
const ACCEL = 42;
const FRICTION = 36;
const BEST_LAP_KEY = 'maidormo-best-lap';

interface LapHudState {
  visible: boolean;
  running: boolean;
  liveSec: number;
  checkpoints: number;
  laps: number;
  lastSec: number | null;
  bestSec: number | null;
}

function readBestLap(): number | null {
  try {
    const raw = window.localStorage.getItem(BEST_LAP_KEY);
    const val = raw ? Number(raw) : NaN;
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

const EMBLEM_SRC: Record<EmblemKey, { src: string; alt: string }> = {
  bitmovin: { src: '/logos/bitmovin.png', alt: 'Bitmovin' },
  unitn: { src: '/logos/unitn.png', alt: 'University of Trento' },
  dedagroup: { src: '/logos/dedagroup.png', alt: 'Dedagroup' },
  kairos: { src: '/kairos-mark.png', alt: 'KAIROS' },
  eurotech: {
    src: '/logos/eurotech.png',
    alt: 'EuroTech Universities Alliance',
  },
};

export const ExploreView = ({
  config,
  onSwitchToRead,
  onOpenPalette,
}: ExploreViewProps) => {
  const map = useMemo(() => createWorldMap(), []);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const assetsRef = useRef<WorldAssets | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openLandmark, setOpenLandmark] = useState<LandmarkId | null>(null);
  const [nearby, setNearby] = useState<InteractionTarget | null>(null);
  const [hasMoved, setHasMoved] = useState(false);
  const [lighting, setLighting] = useState<LightingMode>('auto');
  const [zoomOffset, setZoomOffset] = useState(0);
  const [zoneBanner, setZoneBanner] = useState<ZoneDef | null>(null);
  const [playerDot, setPlayerDot] = useState<Point>({
    x: PLAYER_SPAWN.tx,
    y: PLAYER_SPAWN.ty,
  });
  const [lapHud, setLapHud] = useState<LapHudState>(() => ({
    visible: false,
    running: false,
    liveSec: 0,
    checkpoints: 0,
    laps: 0,
    lastSec: null,
    bestSec: readBestLap(),
  }));
  const [clockLabel, setClockLabel] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );
  const [seasonMode, setSeasonMode] = useState<SeasonMode>('auto');
  const [localSeason, setLocalSeason] = useState<Season>(() =>
    getLocalSeason(),
  );
  const activeSeason: Season = seasonMode === 'auto' ? localSeason : seasonMode;
  const seasonRef = useRef<Season>(activeSeason);
  const lightingRef = useRef<LightingMode>('auto');

  useEffect(() => {
    seasonRef.current = activeSeason;
  }, [activeSeason]);
  const zoomOffsetRef = useRef(0);
  const duskRef = useRef<number>(getLocalDuskFactor());
  const zoneIdRef = useRef<string | null>('town-square');
  const zoneTimerRef = useRef<number | null>(null);
  const minimapTickRef = useRef(0);
  const ballRef = useRef<BallState>({
    x: PITCH_BOUNDS.centerX,
    y: PITCH_BOUNDS.centerY,
    vx: 0,
    vy: 0,
    kickCooldown: 0,
    goalFlash: 0,
    goalX: PITCH_BOUNDS.centerX + 0.5,
    goalY: PITCH_BOUNDS.centerY + 0.5,
    goals: 0,
    resetPending: false,
  });
  const lapRef = useRef({
    running: false,
    startTime: 0,
    offTrackSec: 0,
    onGate: false,
    visited: new Set<'W' | 'S' | 'E'>(),
    laps: 0,
    lastSec: null as number | null,
    bestSec: readBestLap(),
    bannerTimer: 0,
  });

  useEffect(() => {
    lightingRef.current = lighting;
  }, [lighting]);

  useEffect(() => {
    zoomOffsetRef.current = zoomOffset;
  }, [zoomOffset]);

  useEffect(() => {
    return () => {
      if (zoneTimerRef.current !== null) {
        window.clearTimeout(zoneTimerRef.current);
      }
    };
  }, []);

  // Keep the local clock label and auto season fresh
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClockLabel(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      );
      setLocalSeason(getLocalSeason(now));
    };
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const playerRef = useRef<PlayerState>({
    x: PLAYER_SPAWN.tx,
    y: PLAYER_SPAWN.ty,
    vx: 0,
    vy: 0,
    speed: WALK_SPEED,
    facing: 'down',
    moving: false,
    jogging: false,
    walkDist: 0,
  });
  const camRef = useRef<SmoothCamera>({
    x: PLAYER_SPAWN.tx + 0.5,
    y: PLAYER_SPAWN.ty + 0.5,
    initialized: false,
  });
  const pathRef = useRef<Point[]>([]);
  const pendingLandmarkRef = useRef<LandmarkId | null>(null);
  const hoveredRef = useRef<LandmarkId | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const openLandmarkRef = useRef<LandmarkId | null>(null);
  const nearbyRef = useRef<InteractionTarget | null>(null);
  const hasMovedRef = useRef(false);

  useEffect(() => {
    openLandmarkRef.current = openLandmark;
  }, [openLandmark]);

  useEffect(() => {
    let alive = true;
    loadWorldAssets()
      .then((assets) => {
        if (!alive) return;
        assetsRef.current = assets;
        setReady(true);
      })
      .catch((err) => {
        if (!alive) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load world assets',
        );
      });
    return () => {
      alive = false;
    };
  }, []);

  const walkToLandmark = useCallback(
    (id: LandmarkId) => {
      const anchor = getLandmarkAnchor(id);
      const p = playerRef.current;
      const dist = Math.hypot(p.x - anchor.x, p.y - anchor.y);
      if (dist <= 1.2) {
        setOpenLandmark(id);
        return;
      }
      pathRef.current = findPath(map, p.x, p.y, anchor.x, anchor.y);
      pendingLandmarkRef.current = id;
      if (!hasMovedRef.current) {
        hasMovedRef.current = true;
        setHasMoved(true);
      }
    },
    [map],
  );

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const assets = assetsRef.current;
    if (!canvas || !ctx || !assets) return;

    // Compact feet hitbox (bottom half of sprite) for natural RPG feel
    const isWalkable = (x: number, y: number) => {
      const rx = 0.24;
      const ry = 0.2;
      const cx = x + 0.5;
      const cy = y + 0.72;
      const checks = [
        [cx - rx, cy - ry],
        [cx + rx, cy - ry],
        [cx - rx, cy + ry],
        [cx + rx, cy + ry],
      ];
      return checks.every(([px, py]) => {
        const tx = Math.floor(px);
        const ty = Math.floor(py);
        if (tx < 0 || tx >= MAP_W || ty < 0 || ty >= MAP_H) return false;
        return map.solid[ty * MAP_W + tx] === 0;
      });
    };

    /**
     * Move with Zelda-style corner-sliding assist so brushing the edge of a
     * tree, fence, or doorway glides smoothly around instead of dead-stopping.
     */
    const moveWithSlide = (p: PlayerState, dx: number, dy: number) => {
      const slideMax = 0.34;
      const slideStep = 0.08;

      if (dx !== 0) {
        if (isWalkable(p.x + dx, p.y)) {
          p.x += dx;
        } else {
          for (let off = slideStep; off <= slideMax; off += slideStep) {
            if (isWalkable(p.x + dx, p.y - off)) {
              p.y -= Math.min(Math.abs(dx) * 0.9, off);
              break;
            }
            if (isWalkable(p.x + dx, p.y + off)) {
              p.y += Math.min(Math.abs(dx) * 0.9, off);
              break;
            }
          }
        }
      }

      if (dy !== 0) {
        if (isWalkable(p.x, p.y + dy)) {
          p.y += dy;
        } else {
          for (let off = slideStep; off <= slideMax; off += slideStep) {
            if (isWalkable(p.x - off, p.y + dy)) {
              p.x -= Math.min(Math.abs(dy) * 0.9, off);
              break;
            }
            if (isWalkable(p.x + off, p.y + dy)) {
              p.x += Math.min(Math.abs(dy) * 0.9, off);
              break;
            }
          }
        }
      }
    };

    const updateFacing = (p: PlayerState, vx: number, vy: number) => {
      const ax = Math.abs(vx);
      const ay = Math.abs(vy);
      if (ax < 0.25 && ay < 0.25) return;
      // Small hysteresis keeps diagonal walking from flickering facing direction
      if (ax > ay * 1.15) p.facing = vx > 0 ? 'right' : 'left';
      else if (ay > ax * 1.15) p.facing = vy > 0 ? 'down' : 'up';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (openLandmarkRef.current) return;
      if (k === 'e' || k === ' ' || k === 'enter') {
        if (nearbyRef.current) {
          e.preventDefault();
          setOpenLandmark(nearbyRef.current.id);
        }
        return;
      }
      if (
        [
          'w',
          'a',
          's',
          'd',
          'arrowup',
          'arrowdown',
          'arrowleft',
          'arrowright',
        ].includes(k)
      ) {
        e.preventDefault();
        keysRef.current.add(k);
        pathRef.current = [];
        pendingLandmarkRef.current = null;
        if (!hasMovedRef.current) {
          hasMovedRef.current = true;
          setHasMoved(true);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let last = performance.now();
    const start = last;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const elapsed = (now - start) / 1000;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.max(1, Math.round(rect.width * dpr));
      const ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const p = playerRef.current;
      p.jogging = isOnRunningTrack(map, p.x, p.y);
      const targetSpeed = p.jogging ? JOG_SPEED : WALK_SPEED;
      // Smoothly ramp speed onto/off the running track (zero sudden speed snap!)
      p.speed += (targetSpeed - p.speed) * (1 - Math.exp(-8 * dt));

      const prevX = p.x;
      const prevY = p.y;

      if (!openLandmarkRef.current) {
        let ix = 0;
        let iy = 0;
        const keys = keysRef.current;
        if (keys.has('w') || keys.has('arrowup')) iy -= 1;
        if (keys.has('s') || keys.has('arrowdown')) iy += 1;
        if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
        if (keys.has('d') || keys.has('arrowright')) ix += 1;

        if (ix !== 0 || iy !== 0) {
          const len = Math.hypot(ix, iy);
          const tvx = (ix / len) * p.speed;
          const tvy = (iy / len) * p.speed;
          const blend = 1 - Math.exp(-ACCEL * dt);
          p.vx += (tvx - p.vx) * blend;
          p.vy += (tvy - p.vy) * blend;
          moveWithSlide(p, p.vx * dt, p.vy * dt);
          updateFacing(p, p.vx, p.vy);
        } else if (pathRef.current.length > 0) {
          const next = pathRef.current[0];
          const tx = next.x - p.x;
          const ty = next.y - p.y;
          const d = Math.hypot(tx, ty);
          const step = p.speed * dt;
          if (d <= step) {
            p.x = next.x;
            p.y = next.y;
            pathRef.current.shift();
          } else {
            const tvx = (tx / d) * p.speed;
            const tvy = (ty / d) * p.speed;
            const blend = 1 - Math.exp(-ACCEL * dt);
            p.vx += (tvx - p.vx) * blend;
            p.vy += (tvy - p.vy) * blend;
            p.x += (tx / d) * step;
            p.y += (ty / d) * step;
            updateFacing(p, tx, ty);
          }

          if (pathRef.current.length === 0 && pendingLandmarkRef.current) {
            const targetId = pendingLandmarkRef.current;
            pendingLandmarkRef.current = null;
            p.vx = 0;
            p.vy = 0;
            setOpenLandmark(targetId);
          }
        } else {
          // Smooth crisp stop when keys released
          const decay = Math.exp(-FRICTION * dt);
          p.vx *= decay;
          p.vy *= decay;
          if (Math.hypot(p.vx, p.vy) < 0.08) {
            p.vx = 0;
            p.vy = 0;
          } else {
            moveWithSlide(p, p.vx * dt, p.vy * dt);
          }
        }
      } else {
        p.vx = 0;
        p.vy = 0;
      }

      const movedDist = Math.hypot(p.x - prevX, p.y - prevY);
      p.moving = movedDist > 0.004;
      if (p.moving) {
        p.walkDist += movedDist;
      }

      // --- Kickable football physics on the Broadcast mini-pitch ---
      const b = ballRef.current;
      if (b.kickCooldown > 0) b.kickCooldown = Math.max(0, b.kickCooldown - dt);
      if (b.goalFlash > 0) {
        b.goalFlash = Math.max(0, b.goalFlash - dt);
        if (b.resetPending && b.goalFlash < 0.7) {
          b.x = PITCH_BOUNDS.centerX;
          b.y = PITCH_BOUNDS.centerY;
          b.vx = 0;
          b.vy = 0;
          b.resetPending = false;
        }
      }

      const pcx = p.x + 0.5;
      const pcy = p.y + 0.65;
      const bcx = b.x + 0.5;
      const bcy = b.y + 0.5;
      const distBall = Math.hypot(bcx - pcx, bcy - pcy);
      if (distBall < 0.62 && b.kickCooldown === 0 && !b.resetPending) {
        const nx = distBall > 0.01 ? (bcx - pcx) / distBall : 1;
        const ny = distBall > 0.01 ? (bcy - pcy) / distBall : 0;
        const power = Math.max(6.8, Math.hypot(p.vx, p.vy) * 1.45);
        b.vx = nx * power;
        b.vy = ny * power;
        b.kickCooldown = 0.14;
      }

      if (!b.resetPending && (Math.abs(b.vx) > 0.02 || Math.abs(b.vy) > 0.02)) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const drag = Math.exp(-3.1 * dt);
        b.vx *= drag;
        b.vy *= drag;

        const cx = b.x + 0.5;
        const cy = b.y + 0.5;
        const inMouth =
          cy >= PITCH_BOUNDS.goalMinY && cy <= PITCH_BOUNDS.goalMaxY;

        if (cy < PITCH_BOUNDS.minY) {
          b.y = PITCH_BOUNDS.minY - 0.5;
          b.vy = Math.abs(b.vy) * 0.72;
        } else if (cy > PITCH_BOUNDS.maxY) {
          b.y = PITCH_BOUNDS.maxY - 0.5;
          b.vy = -Math.abs(b.vy) * 0.72;
        }

        if (cx < PITCH_BOUNDS.minX) {
          if (inMouth) {
            b.goals += 1;
            b.goalFlash = 1.6;
            b.goalX = PITCH_BOUNDS.minX;
            b.goalY = cy;
            b.vx = 0;
            b.vy = 0;
            b.resetPending = true;
          } else {
            b.x = PITCH_BOUNDS.minX - 0.5;
            b.vx = Math.abs(b.vx) * 0.72;
          }
        } else if (cx > PITCH_BOUNDS.maxX) {
          if (inMouth) {
            b.goals += 1;
            b.goalFlash = 1.6;
            b.goalX = PITCH_BOUNDS.maxX;
            b.goalY = cy;
            b.vx = 0;
            b.vy = 0;
            b.resetPending = true;
          } else {
            b.x = PITCH_BOUNDS.maxX - 0.5;
            b.vx = -Math.abs(b.vx) * 0.72;
          }
        }
      }

      // --- City Run Loop lap timer (works CW or CCW via 3 track checkpoints) ---
      const lap = lapRef.current;
      if (lap.bannerTimer > 0)
        lap.bannerTimer = Math.max(0, lap.bannerTimer - dt);
      const feetX = p.x + 0.5;
      const feetY = p.y + 0.72;
      // Covers full width of checkered finish line across both north lanes (y=3..5)
      const inGate =
        p.jogging &&
        feetX >= 19.5 &&
        feetX <= 21.5 &&
        feetY >= 2.8 &&
        feetY <= 5.1;

      if (p.jogging) {
        lap.offTrackSec = 0;
        if (lap.running) {
          if (feetX <= 13.8) lap.visited.add('W');
          if (feetY >= 5.8 && feetX >= 16 && feetX <= 25) lap.visited.add('S');
          if (feetX >= 28.0) lap.visited.add('E');
        }
        if (inGate && !lap.onGate) {
          if (lap.running && lap.visited.size === 3) {
            const split = Math.round((elapsed - lap.startTime) * 10) / 10;
            lap.laps += 1;
            lap.lastSec = split;
            if (lap.bestSec === null || split < lap.bestSec) {
              lap.bestSec = split;
              try {
                window.localStorage.setItem(BEST_LAP_KEY, String(split));
              } catch {
                // ignore storage errors
              }
            }
            lap.bannerTimer = 4.0;
          }
          lap.running = true;
          lap.startTime = elapsed;
          lap.visited.clear();
        }
      } else if (lap.running) {
        lap.offTrackSec += dt;
        if (lap.offTrackSec > 4.0) {
          lap.running = false;
          lap.visited.clear();
        }
      }
      lap.onGate = inGate;

      const target = getInteractionTarget(p.x, p.y);
      if (target?.id !== nearbyRef.current?.id) {
        nearbyRef.current = target;
        setNearby(target);
      }

      // Announce new district quietly when walking into a fresh area
      const zone = getZoneAt(p.x, p.y);
      if (zone && zone.id !== zoneIdRef.current) {
        zoneIdRef.current = zone.id;
        setZoneBanner(zone);
        if (zoneTimerRef.current !== null) {
          window.clearTimeout(zoneTimerRef.current);
        }
        zoneTimerRef.current = window.setTimeout(() => {
          setZoneBanner(null);
        }, 2300);
      }

      // Refresh minimap dot & live lap stopwatch (~8 Hz)
      minimapTickRef.current += dt;
      if (minimapTickRef.current >= 0.12) {
        minimapTickRef.current = 0;
        setPlayerDot({ x: p.x, y: p.y });
        const showHud = p.jogging || lap.running || lap.bannerTimer > 0;
        setLapHud((prev) => {
          const liveSec = lap.running
            ? Math.round((elapsed - lap.startTime) * 10) / 10
            : 0;
          if (
            !showHud &&
            !prev.visible &&
            prev.laps === lap.laps &&
            prev.lastSec === lap.lastSec
          ) {
            return prev;
          }
          return {
            visible: showHud,
            running: lap.running,
            liveSec,
            checkpoints: lap.visited.size,
            laps: lap.laps,
            lastSec: lap.lastSec,
            bestSec: lap.bestSec,
          };
        });
      }

      const targetDusk =
        lightingRef.current === 'auto'
          ? getLocalDuskFactor()
          : lightingRef.current === 'dusk'
            ? 1
            : 0;
      duskRef.current +=
        (targetDusk - duskRef.current) * (1 - Math.exp(-4.5 * dt));

      ctx.save();
      ctx.scale(dpr, dpr);
      const cam = computeCamera(
        rect.width,
        rect.height,
        camRef.current,
        p,
        dt,
        zoomOffsetRef.current,
        target,
      );
      const clickDest =
        pathRef.current.length > 0
          ? pathRef.current[pathRef.current.length - 1]
          : null;
      renderWorld(
        ctx,
        rect.width,
        rect.height,
        map,
        assets,
        p,
        b,
        cam,
        elapsed,
        duskRef.current,
        seasonRef.current,
        target,
        hoveredRef.current,
        clickDest,
      );
      ctx.restore();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [ready, map]);

  const pointerToTile = (
    e: React.MouseEvent<HTMLCanvasElement>,
  ): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const cam = computeCamera(
      rect.width,
      rect.height,
      camRef.current,
      playerRef.current,
      0,
      zoomOffsetRef.current,
      nearbyRef.current,
    );
    const wx = (e.clientX - rect.left - cam.offsetX) / (cam.scale * TILE);
    const wy = (e.clientY - rect.top - cam.offsetY) / (cam.scale * TILE);
    const tx = Math.floor(wx);
    const ty = Math.floor(wy);
    if (tx < 0 || tx >= MAP_W || ty < 0 || ty >= MAP_H) return null;
    return { x: tx, y: ty };
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const t = pointerToTile(e);
    hoveredRef.current = t ? findLandmarkAtTile(t.x, t.y) : null;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (openLandmark) return;
    const t = pointerToTile(e);
    if (!t) return;

    const hit = findLandmarkAtTile(t.x, t.y);
    if (hit) {
      walkToLandmark(hit);
      return;
    }

    const p = playerRef.current;
    pathRef.current = findPath(map, p.x, p.y, t.x, t.y);
    pendingLandmarkRef.current = null;
    if (!hasMovedRef.current) {
      hasMovedRef.current = true;
      setHasMoved(true);
    }
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (openLandmark) return;
    setZoomOffset((z) => {
      const next = e.deltaY < 0 ? z + 1 : z - 1;
      return Math.max(-2, Math.min(2, next));
    });
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-paper-2 text-ink select-none">
      {/* Top-left quiet wordmark */}
      <div className="pointer-events-none fixed top-2.5 left-3 z-20 flex items-center gap-2.5 border-2 border-ink bg-paper/95 px-3 py-1 shadow-[3px_3px_0_#171512]">
        <span className="font-serif text-[1.1rem] leading-none text-ink">
          Elia Gatti
        </span>
        <span className="hidden font-mono text-[10.5px] text-ink-3 sm:inline">
          · MaiDormo Valley
        </span>
      </div>

      {/* Quiet district banner OR City Run Loop stopwatch */}
      {lapHud.visible && !openLandmark ? (
        <div className="pointer-events-none fixed top-14 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 border-2 border-ink bg-paper/95 px-5 py-2 font-mono text-[13px] text-ink shadow-[4px_4px_0_#171512] tabular-nums sm:text-[14px]">
          <span className="font-bold text-accent">RUN</span>
          {lapHud.running ? (
            <>
              <span className="font-semibold">
                {lapHud.liveSec.toFixed(1)}s
              </span>
              <span className="flex items-center gap-1.5" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`inline-block h-2 w-2 rounded-full ${
                      i < lapHud.checkpoints ? 'bg-accent' : 'bg-rule'
                    }`}
                  />
                ))}
              </span>
            </>
          ) : (
            <span className="text-ink-2">cross start line to time lap</span>
          )}
          {lapHud.lastSec !== null && (
            <span className="border-l border-rule pl-3 text-ink-2">
              Lap {lapHud.laps}: {lapHud.lastSec.toFixed(1)}s
            </span>
          )}
          {lapHud.bestSec !== null && (
            <span className="text-ink-3">
              Best {lapHud.bestSec.toFixed(1)}s
            </span>
          )}
        </div>
      ) : (
        zoneBanner &&
        !openLandmark && (
          <div className="pointer-events-none fixed top-14 left-1/2 z-20 -translate-x-1/2 border-2 border-ink bg-paper/95 px-4 py-1.5 text-center shadow-[4px_4px_0_#171512] transition-opacity">
            <div className="font-serif text-lg leading-none text-ink">
              {zoneBanner.name}
            </div>
            <div className="mt-0.5 font-mono text-[10px] tracking-wide text-accent">
              {zoneBanner.subtitle}
            </div>
          </div>
        )
      )}

      {/* Top-right HUD */}
      <div className="fixed top-2.5 right-3 z-20 flex items-center gap-1.5 sm:gap-2">
        <div className="hidden items-center border-2 border-ink bg-paper/95 shadow-[3px_3px_0_#171512] sm:flex">
          <button
            type="button"
            onClick={() => setZoomOffset((z) => Math.max(-2, z - 1))}
            aria-label="Zoom out"
            title="Zoom out (scroll wheel)"
            className="cursor-pointer px-2 py-1 font-mono text-[11px] text-ink hover:bg-paper-2"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => setZoomOffset((z) => Math.min(2, z + 1))}
            aria-label="Zoom in"
            title="Zoom in (scroll wheel)"
            className="cursor-pointer border-l border-ink/30 px-2 py-1 font-mono text-[11px] text-ink hover:bg-paper-2"
          >
            +
          </button>
        </div>
        <button
          type="button"
          onClick={() =>
            setSeasonMode((s) =>
              s === 'auto'
                ? 'spring'
                : s === 'spring'
                  ? 'summer'
                  : s === 'summer'
                    ? 'autumn'
                    : s === 'autumn'
                      ? 'winter'
                      : 'auto',
            )
          }
          title="Synced to calendar month. Click to switch Spring / Summer / Autumn / Winter / Auto."
          className="hidden cursor-pointer border-2 border-ink bg-paper/95 px-2.5 py-1 font-mono text-[11px] capitalize text-ink shadow-[3px_3px_0_#171512] transition-colors hover:bg-paper-2 md:inline-flex"
        >
          {seasonMode === 'auto' ? `Auto · ${localSeason}` : seasonMode}
        </button>
        <button
          type="button"
          onClick={() =>
            setLighting((l) =>
              l === 'auto' ? 'dusk' : l === 'dusk' ? 'day' : 'auto',
            )
          }
          title="Synced to local time. Click to switch Night / Day / Auto."
          className="cursor-pointer border-2 border-ink bg-paper/95 px-2.5 py-1 font-mono text-[11px] text-ink shadow-[3px_3px_0_#171512] transition-colors hover:bg-paper-2"
        >
          {lighting === 'auto'
            ? `Auto · ${clockLabel}`
            : lighting === 'dusk'
              ? 'Night'
              : 'Day'}
        </button>
        <button
          type="button"
          onClick={onOpenPalette}
          className="hidden cursor-pointer border-2 border-ink bg-paper/95 px-2.5 py-1 font-mono text-[11px] text-ink-2 shadow-[3px_3px_0_#171512] transition-colors hover:bg-paper-2 hover:text-ink sm:inline-flex"
        >
          / jump
        </button>
        <button
          type="button"
          onClick={onSwitchToRead}
          className="cursor-pointer border-2 border-ink bg-ink px-3 py-1 font-mono text-[11.5px] text-paper shadow-[3px_3px_0_#c2470b] transition-colors hover:bg-accent"
        >
          Read / CV
        </button>
        <a
          href={config.resume.fileUrl}
          target="_blank"
          rel="noreferrer"
          className="border-2 border-ink bg-paper/95 px-2.5 py-1 font-mono text-[11.5px] text-ink shadow-[3px_3px_0_#171512] transition-colors hover:bg-paper-2"
        >
          PDF
        </a>
      </div>

      {/* Main Canvas */}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMove}
        onWheel={handleCanvasWheel}
        aria-label="Interactive pixel-art village map of Elia Gatti's portfolio"
        className="block h-full w-full cursor-pointer [image-rendering:pixelated]"
      />

      {!ready && !error && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center bg-paper-2 font-mono text-xs text-ink-3">
          Loading valley…
        </div>
      )}
      {error && (
        <div className="fixed inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-paper p-6 text-center">
          <p className="font-mono text-xs text-accent">{error}</p>
          <button
            type="button"
            onClick={onSwitchToRead}
            className="cursor-pointer border-2 border-ink bg-ink px-4 py-2 font-mono text-xs text-paper"
          >
            Open Read / CV view
          </button>
        </div>
      )}

      {/* Contextual inspect prompt with crisp retina brand logos (zero mixel clash!) */}
      {nearby && !openLandmark && (
        <button
          type="button"
          onClick={() => setOpenLandmark(nearby.id)}
          className="fixed bottom-14 left-1/2 z-20 flex -translate-x-1/2 cursor-pointer items-center gap-2.5 border-2 border-ink bg-paper px-3.5 py-2 font-mono text-[12px] text-ink shadow-[4px_4px_0_#171512] transition-transform hover:-translate-y-0.5 sm:bottom-12"
        >
          <span className="border border-ink bg-accent px-1.5 py-0.5 text-[10px] text-paper">
            E
          </span>
          <span className="font-medium">{nearby.label}</span>
          {nearby.emblems && nearby.emblems.length > 0 ? (
            <span className="flex items-center gap-1.5 border-l border-rule pl-2">
              {nearby.emblems.map((key) => (
                <img
                  key={key}
                  src={EMBLEM_SRC[key].src}
                  alt={EMBLEM_SRC[key].alt}
                  className="h-4 w-auto max-w-[72px] object-contain"
                />
              ))}
            </span>
          ) : (
            <span className="text-ink-3">· {nearby.tag}</span>
          )}
        </button>
      )}

      {/* Compact pixel minimap (bottom-right, desktop) so exploration never feels lost */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-3 bottom-12 z-20 hidden border-2 border-ink bg-paper/92 p-1.5 shadow-[3px_3px_0_#171512] md:block"
      >
        <div
          className={`relative ${
            activeSeason === 'winter'
              ? 'bg-[#dde5ec]'
              : activeSeason === 'spring'
                ? 'bg-[#9ec488]'
                : activeSeason === 'autumn'
                  ? 'bg-[#b8a872]'
                  : 'bg-[#9ab082]'
          }`}
          style={{ width: 88, height: 60 }}
        >
          {/* Running track oval hint */}
          <div
            className="absolute rounded-sm border border-[#d69f73]"
            style={{
              left: `${(11 / MAP_W) * 100}%`,
              top: `${(3 / MAP_H) * 100}%`,
              width: `${(20 / MAP_W) * 100}%`,
              height: `${(5 / MAP_H) * 100}%`,
            }}
          />
          {BUILDINGS.map((b) => (
            <div
              key={b.id}
              className={`absolute h-1.5 w-1.5 ${
                b.playable ? 'bg-accent' : 'bg-ink'
              }`}
              style={{
                left: `${((b.tx + 1.5) / MAP_W) * 100}%`,
                top: `${((b.ty + 1.5) / MAP_H) * 100}%`,
              }}
            />
          ))}
          <div
            className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-paper"
            style={{
              left: `${((playerDot.x + 0.5) / MAP_W) * 100}%`,
              top: `${((playerDot.y + 0.5) / MAP_H) * 100}%`,
            }}
          />
        </div>
      </div>

      {/* Quiet bottom bar */}
      <div className="pointer-events-none fixed right-3 bottom-2.5 left-3 z-20 flex flex-col items-center gap-1.5">
        {!hasMoved && ready && (
          <div className="border border-ink/40 bg-paper/90 px-3 py-0.5 font-mono text-[10.5px] text-ink-2">
            WASD / arrows or click anywhere · E to inspect
          </div>
        )}
        <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {BUILDINGS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => walkToLandmark(b.id)}
              className={`shrink-0 cursor-pointer border border-ink px-2 py-0.5 font-mono text-[10.5px] transition-colors ${
                nearby?.id === b.id
                  ? 'bg-accent text-paper'
                  : 'bg-paper/92 text-ink hover:bg-paper-2'
              }`}
            >
              {b.playable ? `${b.label} ★` : b.label}
            </button>
          ))}
        </div>
      </div>

      <LandmarkDialog
        landmark={openLandmark}
        config={config}
        onClose={() => setOpenLandmark(null)}
        onSwitchToRead={onSwitchToRead}
      />
    </div>
  );
};
