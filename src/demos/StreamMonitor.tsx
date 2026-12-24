import { useEffect, useRef, useState } from 'react';

interface QualityTier {
  label: string;
  bitrate: string;
  pixelSize: number;
  minMbps: number;
}

const TIERS: QualityTier[] = [
  { label: '360p', bitrate: '0.8 Mbps', pixelSize: 7, minMbps: 0 },
  { label: '720p', bitrate: '3.2 Mbps', pixelSize: 3, minMbps: 2.5 },
  { label: '1080p', bitrate: '7.5 Mbps', pixelSize: 1, minMbps: 6.5 },
];

const getTier = (mbps: number): QualityTier => {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (mbps >= TIERS[i].minMbps) return TIERS[i];
  }
  return TIERS[0];
};

/**
 * Interactive mini broadcast feed combining MPEG-DASH adaptive bitrate
 * (scrub network bandwidth to watch real-time resolution/buffer adaptation)
 * with KAIROS live football segment/event tagging.
 */
export const StreamMonitor = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bandwidth, setBandwidth] = useState(8.5);
  const [playing, setPlaying] = useState(true);
  const [bufferSec, setBufferSec] = useState(6.0);
  const [eventTag, setEventTag] = useState('LIVE PLAY · MIDFIELD BUILD-UP');

  const bwRef = useRef(bandwidth);
  const playingRef = useRef(playing);
  const bufferRef = useRef(6.0);

  useEffect(() => {
    bwRef.current = bandwidth;
  }, [bandwidth]);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  const tier = getTier(bandwidth);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const W = 280;
    const H = 128;
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const octx = off.getContext('2d');
    if (!octx) return;

    let rafId = 0;
    let simTime = 0;
    let last = performance.now();
    let uiTick = 0;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const bw = bwRef.current;
      const curTier = getTier(bw);
      // Very low bandwidth (< 0.7 Mbps) simulates rebuffering stall
      const stalling = bw < 0.7;

      if (playingRef.current) {
        if (stalling) {
          bufferRef.current = Math.max(0, bufferRef.current - dt * 1.8);
        } else {
          const targetBuf = Math.min(10, 2.5 + bw * 0.75);
          bufferRef.current += (targetBuf - bufferRef.current) * dt * 1.4;
        }
        if (!stalling || bufferRef.current > 0.2) {
          simTime += dt;
        }
      }

      // Render crisp synthetic football broadcast scene into offscreen canvas
      const px = curTier.pixelSize;
      const sw = Math.max(32, Math.floor(W / px));
      const sh = Math.max(18, Math.floor(H / px));
      if (off.width !== sw || off.height !== sh) {
        off.width = sw;
        off.height = sh;
      }

      const sx = sw / W;
      const sy = sh / H;
      octx.save();
      octx.scale(sx, sy);

      // Mown grass stripes
      for (let i = 0; i < 10; i++) {
        octx.fillStyle = i % 2 === 0 ? '#5c7c4e' : '#658856';
        octx.fillRect(i * 28, 0, 28, H);
      }

      // Pitch lines
      octx.strokeStyle = 'rgba(248, 244, 234, 0.85)';
      octx.lineWidth = 2;
      octx.strokeRect(10, 10, W - 20, H - 20);
      octx.beginPath();
      octx.moveTo(W / 2, 10);
      octx.lineTo(W / 2, H - 10);
      octx.stroke();
      octx.beginPath();
      octx.arc(W / 2, H / 2, 18, 0, Math.PI * 2);
      octx.stroke();
      // Penalty boxes
      octx.strokeRect(10, 34, 30, 60);
      octx.strokeRect(W - 40, 34, 30, 60);

      // Animated attack cycle (10s loop with shot & goal moment!)
      const cycle = simTime % 10;
      const isGoal = cycle > 7.6 && cycle < 9.2;
      const isDownTime = cycle >= 9.2;

      const ballX = isGoal
        ? W - 14
        : isDownTime
          ? W / 2
          : 55 + (cycle / 7.6) * (W - 72);
      const ballY = isGoal
        ? H / 2 + Math.sin(cycle * 14) * 3
        : H / 2 + Math.sin(cycle * 2.4) * 26;

      // Team A (paper cream) vs Team B (international orange) tiny players
      const teamA = [
        [ballX - 24, ballY - 12],
        [ballX - 8, ballY + 8],
        [ballX - 46, H / 2 + Math.sin(simTime) * 16],
        [68, 42 + Math.cos(simTime * 1.1) * 10],
      ];
      const teamB = [
        [ballX + 16, ballY + 4],
        [ballX + 6, ballY - 16],
        [W - 22, H / 2 + Math.sin(simTime * 2) * 10],
        [170, 84 + Math.cos(simTime * 1.3) * 12],
      ];

      for (const [pxPos, pyPos] of teamA) {
        const cx = Math.max(16, Math.min(W - 16, pxPos));
        const cy = Math.max(16, Math.min(H - 16, pyPos));
        octx.fillStyle = '#171512';
        octx.fillRect(cx - 4, cy - 4, 8, 8);
        octx.fillStyle = '#f6f3ec';
        octx.fillRect(cx - 3, cy - 3, 6, 6);
      }
      for (const [pxPos, pyPos] of teamB) {
        const cx = Math.max(16, Math.min(W - 16, pxPos));
        const cy = Math.max(16, Math.min(H - 16, pyPos));
        octx.fillStyle = '#171512';
        octx.fillRect(cx - 4, cy - 4, 8, 8);
        octx.fillStyle = '#c2470b';
        octx.fillRect(cx - 3, cy - 3, 6, 6);
      }

      // Ball + subtle motion trail
      octx.fillStyle = '#171512';
      octx.beginPath();
      octx.arc(ballX, ballY, 4.2, 0, Math.PI * 2);
      octx.fill();
      octx.fillStyle = '#fcfaf4';
      octx.beginPath();
      octx.arc(ballX, ballY, 2.8, 0, Math.PI * 2);
      octx.fill();

      // Goal flash banner inside feed
      if (isGoal) {
        octx.fillStyle = 'rgba(194, 71, 11, 0.9)';
        octx.fillRect(W / 2 - 44, H / 2 - 14, 88, 28);
        octx.fillStyle = '#fcfaf4';
        octx.font = 'bold 14px "JetBrains Mono", monospace';
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillText('GOAL', W / 2, H / 2 + 1);
      }

      octx.restore();

      // Blit pixelated offscreen buffer onto crisp display canvas (real visual ABR!)
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(off, 0, 0, sw, sh, 0, 0, W, H);

      // Subtle CRT scanlines
      ctx.fillStyle = 'rgba(23, 21, 18, 0.08)';
      for (let y = 0; y < H; y += 3) {
        ctx.fillRect(0, y, W, 1);
      }

      // Buffering overlay when bandwidth collapses
      if (stalling && bufferRef.current <= 0.25) {
        ctx.fillStyle = 'rgba(23, 21, 18, 0.62)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f6f3ec';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('REBUFFERING', W / 2, H / 2);
      }

      // Update React HUD text cleanly (~5 Hz)
      uiTick += dt;
      if (uiTick >= 0.2) {
        uiTick = 0;
        setBufferSec(Math.round(bufferRef.current * 10) / 10);
        if (stalling && bufferRef.current <= 0.25) {
          setEventTag('BUFFER UNDERRUN · DROPPING TO 360p');
        } else if (isGoal) {
          setEventTag('KAIROS MOMENT · GOAL DETECTED');
        } else if (isDownTime) {
          setEventTag('DOWN TIME · KICKOFF RESET');
        } else {
          setEventTag('LIVE PLAY · ACTIVE SEGMENT');
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="border-2 border-ink bg-paper-2 p-3.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-accent" />
          <span className="font-bold text-ink">ABR STREAM</span>
          <span className="border border-ink bg-paper px-1.5 py-0.5 text-ink">
            {tier.label} · {tier.bitrate}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="cursor-pointer border border-ink bg-paper px-2 py-0.5 text-ink hover:bg-ink hover:text-paper"
        >
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[280px_1fr]">
        <div className="overflow-hidden border-2 border-ink bg-ink">
          <canvas
            ref={canvasRef}
            width={280}
            height={128}
            className="block h-32 w-full [image-rendering:pixelated]"
          />
        </div>

        <div className="flex flex-col justify-between gap-3 font-mono text-[11px]">
          <div className="border-l-2 border-accent pl-2.5 text-ink">
            {eventTag}
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-ink-2">
              <span>Network bandwidth</span>
              <span className="font-bold text-ink">
                {bandwidth.toFixed(1)} Mbps
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={12}
              step={0.1}
              value={bandwidth}
              onChange={(e) => setBandwidth(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </label>

          <div className="space-y-1">
            <div className="flex justify-between text-[10.5px] text-ink-3">
              <span>DASH playout buffer</span>
              <span>{bufferSec.toFixed(1)}s</span>
            </div>
            <div className="h-2 w-full border border-ink bg-paper">
              <div
                className={`h-full transition-all duration-200 ${
                  bufferSec < 1.5 ? 'bg-accent' : 'bg-[#5c7c4e]'
                }`}
                style={{ width: `${Math.min(100, (bufferSec / 10) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
