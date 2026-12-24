import { useMemo, useState } from 'react';

interface Vertex {
  id: number;
  label: string;
  x: number;
  y: number;
}

interface Hyperedge {
  id: string;
  pins: number[];
  isHub?: boolean;
}

const GPU_COLORS = ['#171512', '#c2470b', '#52684d', '#5e7480'] as const;
const GPU_LABELS = ['GPU 0', 'GPU 1', 'GPU 2', 'GPU 3'] as const;

const VERTICES: Vertex[] = [
  { id: 0, label: 'v0', x: 14, y: 22 },
  { id: 1, label: 'v1', x: 30, y: 18 },
  { id: 2, label: 'v2', x: 24, y: 42 },
  { id: 3, label: 'v3', x: 52, y: 16 },
  { id: 4, label: 'v4', x: 66, y: 24 },
  { id: 5, label: 'v5', x: 56, y: 44 },
  { id: 6, label: 'v6', x: 84, y: 26 },
  { id: 7, label: 'v7', x: 86, y: 54 },
  { id: 8, label: 'v8', x: 64, y: 74 },
  { id: 9, label: 'v9', x: 40, y: 78 },
  { id: 10, label: 'v10', x: 18, y: 72 },
  { id: 11, label: 'v11', x: 38, y: 56 },
];

const HYPEREDGES: Hyperedge[] = [
  { id: 'e0', pins: [0, 1, 2] },
  { id: 'e1', pins: [3, 4, 5] },
  { id: 'e2', pins: [4, 6, 7] },
  { id: 'e3', pins: [8, 9, 10] },
  { id: 'e4', pins: [10, 11, 2] },
  { id: 'e5', pins: [5, 7, 8] },
  { id: 'e6', pins: [1, 3, 5] },
  // Sharded hub hyperedges crossing the graph
  { id: 'hubA', pins: [2, 5, 9, 11], isHub: true },
  { id: 'hubB', pins: [0, 3, 6, 8], isHub: true },
];

const INITIAL_PART = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3];
/** Verified global minimum cut (6/9 cut hyperedges, exact 3-per-GPU balance). */
const OPTIMAL_PART = [0, 1, 0, 1, 2, 1, 2, 2, 3, 3, 3, 0];

export const HypergraphLab = () => {
  const [part, setPart] = useState<number[]>(INITIAL_PART);
  const [brush, setBrush] = useState<number | null>(null);

  const stats = useMemo(() => {
    const counts = [0, 0, 0, 0];
    for (const g of part) counts[g]++;

    let cut = 0;
    let connectivity = 0;
    const edgeStatus = HYPEREDGES.map((e) => {
      const gpus = new Set(e.pins.map((p) => part[p]));
      const isCut = gpus.size > 1;
      if (isCut) {
        cut++;
        connectivity += gpus.size - 1;
      }
      return { id: e.id, isCut, span: gpus.size };
    });

    const maxLoad = Math.max(...counts);
    const balanced = maxLoad <= 3;

    return { counts, cut, connectivity, balanced, edgeStatus };
  }, [part]);

  const handleVertexClick = (id: number) => {
    setPart((prev) => {
      const next = [...prev];
      next[id] = brush !== null ? brush : (prev[id] + 1) % 4;
      return next;
    });
  };

  const runHeuristic = () => {
    // Deterministic rebalance + FM-style local-search refinement pass
    setPart((prev) => {
      let best = [...prev];
      const score = (arr: number[]) => {
        const counts = [0, 0, 0, 0];
        arr.forEach((g) => counts[g]++);
        const excess = counts.reduce((acc, c) => acc + Math.max(0, c - 3), 0);
        let pen = excess * 30;
        for (const e of HYPEREDGES) {
          const s = new Set(e.pins.map((p) => arr[p])).size;
          if (s > 1) pen += (s - 1) * 2 + 1;
        }
        return pen;
      };
      let bestS = score(best);

      // Phase 1: single-vertex moves (fixes any manual imbalance & improves cut)
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < best.length; i++) {
          for (let g = 0; g < 4; g++) {
            if (best[i] === g) continue;
            const trial = [...best];
            trial[i] = g;
            const ts = score(trial);
            if (ts < bestS) {
              bestS = ts;
              best = trial;
            }
          }
        }
      }

      // Phase 2: pair swaps preserve exact 3-per-GPU balance while slashing cuts
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < best.length; i++) {
          for (let j = i + 1; j < best.length; j++) {
            if (best[i] === best[j]) continue;
            const trial = [...best];
            const tmp = trial[i];
            trial[i] = trial[j];
            trial[j] = tmp;
            const ts = score(trial);
            if (ts < bestS) {
              bestS = ts;
              best = trial;
            }
          }
        }
      }
      return best;
    });
  };

  return (
    <div className="space-y-5">
      <p className="text-[14px] leading-relaxed text-ink-2">
        Assign the 12 vertices across 4 GPUs (3 per GPU) while keeping{' '}
        <span className="font-mono text-accent">orange cut hyperedges</span>{' '}
        low.
      </p>

      {/* GPU brush bar */}
      <div className="flex flex-wrap items-center gap-2">
        {GPU_LABELS.map((label, g) => (
          <button
            key={label}
            type="button"
            onClick={() => setBrush((b) => (b === g ? null : g))}
            className={`flex cursor-pointer items-center gap-1.5 border-2 border-ink px-2.5 py-1 font-mono text-[11.5px] ${
              brush === g ? 'bg-paper-2 ring-2 ring-accent' : 'bg-paper'
            }`}
          >
            <span
              className="inline-block h-2.5 w-2.5"
              style={{ backgroundColor: GPU_COLORS[g] }}
            />
            <span>{label}</span>
            <span
              className={
                stats.counts[g] > 3 ? 'text-accent font-bold' : 'text-ink-3'
              }
            >
              ({stats.counts[g]}/3)
            </span>
          </button>
        ))}
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={runHeuristic}
            className="cursor-pointer border-2 border-ink bg-accent px-3 py-1 font-mono text-[11.5px] text-paper hover:bg-ink"
          >
            Refine
          </button>
          <button
            type="button"
            onClick={() => setPart(OPTIMAL_PART)}
            className="cursor-pointer border-2 border-ink bg-paper px-2.5 py-1 font-mono text-[11.5px] text-ink hover:bg-paper-2"
          >
            Good cut
          </button>
          <button
            type="button"
            onClick={() => setPart(INITIAL_PART)}
            className="cursor-pointer border-2 border-ink bg-paper px-2.5 py-1 font-mono text-[11.5px] text-ink hover:bg-paper-2"
          >
            Scramble
          </button>
        </div>
      </div>

      {/* Interactive hypergraph SVG */}
      <div className="grid gap-4 sm:grid-cols-[1fr_175px]">
        <div className="border-2 border-ink bg-paper p-2">
          <svg viewBox="0 0 100 94" className="block h-64 w-full select-none">
            {HYPEREDGES.map((e, ei) => {
              const status = stats.edgeStatus[ei];
              const cx =
                e.pins.reduce((s, p) => s + VERTICES[p].x, 0) / e.pins.length;
              const cy =
                e.pins.reduce((s, p) => s + VERTICES[p].y, 0) / e.pins.length;
              const stroke = status.isCut ? '#c2470b' : '#99a684';
              return (
                <g key={e.id}>
                  {e.pins.map((pid) => {
                    const v = VERTICES[pid];
                    return (
                      <line
                        key={`${e.id}-${pid}`}
                        x1={cx}
                        y1={cy}
                        x2={v.x}
                        y2={v.y}
                        stroke={stroke}
                        strokeWidth={e.isHub ? 1.2 : 1}
                        strokeDasharray={status.isCut ? '2 1.5' : undefined}
                        opacity={status.isCut ? 0.9 : 0.65}
                      />
                    );
                  })}
                  <rect
                    x={cx - 1.8}
                    y={cy - 1.8}
                    width={3.6}
                    height={3.6}
                    fill={status.isCut ? '#c2470b' : '#f6f3ec'}
                    stroke="#171512"
                    strokeWidth={0.5}
                  />
                </g>
              );
            })}

            {VERTICES.map((v) => {
              const g = part[v.id];
              return (
                <g
                  key={v.id}
                  onClick={() => handleVertexClick(v.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={v.x - 4.6}
                    y={v.y - 4.6}
                    width={9.2}
                    height={9.2}
                    fill={GPU_COLORS[g]}
                    stroke="#171512"
                    strokeWidth={0.9}
                  />
                  <text
                    x={v.x}
                    y={v.y + 1.1}
                    textAnchor="middle"
                    fill="#fbf9f3"
                    fontSize={3.1}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {v.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Score card */}
        <div className="flex flex-col justify-between gap-4 border-2 border-ink bg-paper-2 p-3.5 font-mono">
          <div className="space-y-3">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-ink-3">
                Cut hyperedges
              </div>
              <div className="mt-0.5 font-serif text-4xl leading-none text-ink">
                {stats.cut}
                <span className="font-mono text-xs text-ink-3">
                  {' '}
                  / {HYPEREDGES.length}
                </span>
              </div>
            </div>
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-ink-3">
                λ − 1 connectivity
              </div>
              <div className="mt-0.5 text-xl text-ink">
                {stats.connectivity}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-ink-3">
                Balance
              </div>
              <div
                className={`mt-0.5 text-sm ${
                  stats.balanced ? 'text-[#42563d]' : 'text-accent'
                }`}
              >
                {stats.balanced ? 'Balanced (3/GPU)' : 'Imbalanced'}
              </div>
            </div>
          </div>

          <p className="border-l-2 border-accent pl-2 text-[10.5px] leading-relaxed text-ink-2">
            Thesis runs sharded hubs on 4× H200 NVL with bitwise-deterministic
            coarsening.
          </p>
        </div>
      </div>

      <div className="border-t border-rule pt-3 font-mono text-[11px] text-ink-3">
        M.S. thesis (in progress): 17.7% smaller cuts than Zoltan PHG · 68.5×
        faster than Mt-KaHyPar Quality (billion-pin graph vs 32 CPU threads).
      </div>
    </div>
  );
};
