import { useMemo, useState } from 'react';

type KernelMode = 'thread' | 'warp' | 'hybrid';

const ROWS = 24;
const COLS = 24;
const PEAK_BW = 933; // NVIDIA A30 HBM2 peak GB/s

/** Deterministic toy CSR matrix showing how row-degree skew hurts warp utilization. */
function buildMatrixRows(skew: number): number[][] {
  const rows: number[][] = [];
  for (let r = 0; r < ROWS; r++) {
    const out: number[] = [];
    // Diagonal neighborhood
    for (let d = -1; d <= 1; d++) {
      const c = r + d;
      if (c >= 0 && c < COLS) out.push(c);
    }
    // Skew adds heavy "hub" rows simulating power-law graphs
    const isHub =
      skew > 0 &&
      (r === 6 || (skew > 40 && r === 15) || (skew > 75 && r === 20));
    if (isHub) {
      const count = Math.min(COLS, Math.round(4 + (skew / 100) * 18));
      for (let c = 0; c < COLS; c++) {
        if (
          !out.includes(c) &&
          (c * 7 + r * 3) % Math.max(1, Math.round(COLS / count)) === 0
        ) {
          out.push(c);
        }
      }
    } else if ((r * 13) % 5 === 0) {
      const extra = (r * 7 + 5) % COLS;
      if (!out.includes(extra)) out.push(extra);
    }
    rows.push(out.sort((a, b) => a - b));
  }
  return rows;
}

export const SpMVLab = () => {
  const [mode, setMode] = useState<KernelMode>('hybrid');
  const [skew, setSkew] = useState(55);
  const [overschedule, setOverschedule] = useState(false);

  const rows = useMemo(() => buildMatrixRows(skew), [skew]);

  const metrics = useMemo(() => {
    const lengths = rows.map((r) => r.length);
    const maxLen = Math.max(...lengths);
    const avgLen = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const imbalance = maxLen / Math.max(1, avgLen);

    let util = 0.72;
    let bw = 590;
    let note = '';

    if (mode === 'thread') {
      util = Math.max(0.18, Math.min(0.68, 0.72 - (imbalance - 1.3) * 0.14));
      bw = PEAK_BW * util;
      note =
        imbalance > 2.6
          ? 'One thread stalls on a dense hub row while 31 lanes sit idle.'
          : 'Uniform short rows keep thread-per-row overhead low.';
    } else if (mode === 'warp') {
      util = Math.min(0.67, 0.41 + avgLen * 0.05);
      bw = PEAK_BW * util;
      note =
        avgLen < 4.5
          ? 'Short rows leave most warp lanes idle; hub rows stay coalesced.'
          : 'Longer rows keep all 32 lanes busy with coalesced reads.';
    } else {
      util = Math.min(0.696, 0.696 - Math.abs(skew - 50) * 0.0005);
      bw = 649 * (util / 0.696);
      note =
        'Short rows run thread-per-row; dense hub rows run warp-per-row (649 GB/s, 70% of A30 peak).';
    }

    if (overschedule) {
      if (mode === 'thread') {
        bw = 60.0;
        note =
          'Fixed thread-per-row avoids launch overscheduling (~60.0 GB/s on A30).';
      } else if (mode === 'warp') {
        bw = 31.0;
        note =
          'One warp per short row inflates block count and stalls the scheduler.';
      } else {
        bw = 22.4;
        note =
          '>800k blocks launched: scheduler overhead drops bandwidth from 60.0 to 22.4 GB/s on A30.';
      }
      util = bw / PEAK_BW;
    }

    const activeRowHighlight = rows.map((r) => {
      if (overschedule) return 'stall';
      if (mode === 'thread') return r.length > 8 ? 'warn' : 'ok';
      if (mode === 'warp') return r.length <= 3 ? 'warn' : 'ok';
      return r.length > 8 ? 'warp' : 'thread';
    });

    return {
      bw: Math.round(bw * 10) / 10,
      pctPeak: Math.round((bw / PEAK_BW) * 100),
      maxLen,
      avgLen: Math.round(avgLen * 10) / 10,
      note,
      activeRowHighlight,
    };
  }, [rows, mode, skew, overschedule]);

  const gbpsRatio = Math.max(4, Math.min(100, (metrics.bw / PEAK_BW) * 100));

  return (
    <div className="space-y-5">
      <p className="text-[14px] leading-relaxed text-ink-2">
        Switch CSR schedules and row-degree skew to see how warp utilization
        changes on irregular matrices.
      </p>

      {/* Kernel switcher */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['thread', 'Thread / row'],
            ['warp', 'Warp / row'],
            ['hybrid', 'Hybrid (v2)'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setMode(k)}
            className={`cursor-pointer border-2 border-ink px-3 py-1.5 font-mono text-[12px] transition-colors ${
              mode === k
                ? 'bg-accent text-paper'
                : 'bg-paper text-ink hover:bg-paper-2'
            }`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setOverschedule((v) => !v)}
          className={`ml-auto cursor-pointer border-2 border-ink px-3 py-1.5 font-mono text-[12px] transition-colors ${
            overschedule
              ? 'bg-ink text-paper'
              : 'bg-paper-2 text-ink hover:bg-accent/15'
          }`}
        >
          {overschedule ? '226M-row cliff: ON' : 'Trigger >800k-block cliff'}
        </button>
      </div>

      {/* Main split */}
      <div className="grid gap-5 sm:grid-cols-[1fr_210px]">
        {/* Matrix visual */}
        <div className="border-2 border-ink bg-paper p-3">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-ink-3">
            <span>CSR toy matrix (24×24)</span>
            <span>
              max {metrics.maxLen} · avg {metrics.avgLen} nnz/row
            </span>
          </div>
          <div
            className="mx-auto grid max-w-[236px] gap-[2px]"
            style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
          >
            {rows.map((cols, r) => {
              const kind = metrics.activeRowHighlight[r];
              return Array.from({ length: COLS }, (_, c) => {
                const filled = cols.includes(c);
                let bg = 'bg-paper-2/70';
                if (filled) {
                  if (kind === 'stall') bg = 'bg-accent';
                  else if (kind === 'warn') bg = 'bg-accent/70';
                  else if (kind === 'warp') bg = 'bg-accent';
                  else bg = 'bg-ink';
                }
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`aspect-square ${bg} transition-colors duration-200`}
                  />
                );
              });
            })}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-[10.5px] text-ink-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-ink" />
              {mode === 'hybrid' ? 'thread-per-row' : 'healthy rows'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-accent" />
              {overschedule
                ? 'overscheduled stall'
                : mode === 'hybrid'
                  ? 'warp-per-row (hub)'
                  : 'stalled / under-utilized'}
            </span>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-4 border-2 border-ink bg-paper-2 p-3.5">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-ink-3">
              Simulated throughput
            </div>
            <div className="mt-1 font-serif text-4xl leading-none text-ink">
              {metrics.bw}{' '}
              <span className="font-mono text-xs text-ink-3">GB/s</span>
            </div>
            <div className="mt-2 h-3 w-full border border-ink bg-paper">
              <div
                className={`h-full transition-all duration-300 ${
                  overschedule ? 'bg-accent' : 'bg-ink'
                }`}
                style={{ width: `${gbpsRatio}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[11px] text-ink-3">
              <span>{metrics.pctPeak}% of A30 peak</span>
              <span>933 GB/s</span>
            </div>
          </div>

          <label className="block space-y-1.5">
            <div className="flex justify-between font-mono text-[11px] text-ink">
              <span>Row-degree skew</span>
              <span>{skew}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={skew}
              onChange={(e) => setSkew(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </label>

          <p className="border-l-2 border-accent pl-2.5 font-mono text-[11px] leading-relaxed text-ink-2">
            {metrics.note}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3 font-mono text-[11px] text-ink-3">
        <span>
          Measured on A30: 649 GB/s · 122 GFLOPS · 1.10× cuSPARSE (2.4M rows)
        </span>
        <a
          href="https://github.com/MaiDormo/cuda-SpMV"
          target="_blank"
          rel="noreferrer"
          className="text-ink underline decoration-rule underline-offset-4 hover:text-accent"
        >
          cuda-SpMV source ↗
        </a>
      </div>
    </div>
  );
};
