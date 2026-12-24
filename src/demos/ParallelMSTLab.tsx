import { useMemo, useState } from 'react';

interface Node {
  id: number;
  label: string;
  rank: number;
  x: number;
  y: number;
}

interface Edge {
  id: number;
  u: number;
  v: number;
  w: number;
}

const RANK_COLORS = ['#171512', '#c2470b', '#52684d', '#5e7480'] as const;

const NODES: Node[] = [
  { id: 0, label: '0', rank: 0, x: 14, y: 22 },
  { id: 1, label: '1', rank: 0, x: 34, y: 14 },
  { id: 2, label: '2', rank: 0, x: 24, y: 46 },
  { id: 3, label: '3', rank: 1, x: 52, y: 22 },
  { id: 4, label: '4', rank: 1, x: 74, y: 15 },
  { id: 5, label: '5', rank: 1, x: 86, y: 42 },
  { id: 6, label: '6', rank: 2, x: 16, y: 74 },
  { id: 7, label: '7', rank: 2, x: 42, y: 62 },
  { id: 8, label: '8', rank: 3, x: 64, y: 54 },
  { id: 9, label: '9', rank: 3, x: 76, y: 78 },
];

const BASE_PAIRS: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [1, 2],
  [1, 3],
  [2, 3],
  [2, 6],
  [2, 7],
  [3, 4],
  [3, 7],
  [3, 8],
  [4, 5],
  [4, 8],
  [5, 8],
  [5, 9],
  [6, 7],
  [7, 8],
  [7, 9],
  [8, 9],
];

function makeEdges(seed: number): Edge[] {
  // Deterministic distinct weights (1..36) so the MST is unique
  let s = seed >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const pool = Array.from({ length: 34 }, (_, i) => i + 2);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return BASE_PAIRS.map(([u, v], id) => ({ id, u, v, w: pool[id] }));
}

function buildDsu(n: number) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number): boolean => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return false;
    parent[rb] = ra;
    return true;
  };
  return { find, union };
}

function computeExactMstWeight(edges: Edge[]): number {
  const dsu = buildDsu(NODES.length);
  let total = 0;
  for (const e of [...edges].sort((a, b) => a.w - b.w)) {
    if (dsu.union(e.u, e.v)) total += e.w;
  }
  return total;
}

export const ParallelMSTLab = () => {
  const [seed, setSeed] = useState(42);
  const [selected, setSelected] = useState<number[]>([]);
  const [lastRoundIds, setLastRoundIds] = useState<number[]>([]);
  const [round, setRound] = useState(0);
  const [status, setStatus] = useState(
    'Click edges manually or step Borůvka rounds.',
  );

  const edges = useMemo(() => makeEdges(seed), [seed]);
  const optimalWeight = useMemo(() => computeExactMstWeight(edges), [edges]);

  const graphState = useMemo(() => {
    const dsu = buildDsu(NODES.length);
    let weight = 0;
    for (const id of selected) {
      const e = edges[id];
      if (e) {
        dsu.union(e.u, e.v);
        weight += e.w;
      }
    }
    const roots = new Set(NODES.map((n) => dsu.find(n.id)));
    return {
      dsu,
      weight,
      components: roots.size,
      complete: roots.size === 1,
    };
  }, [edges, selected]);

  const toggleEdge = (id: number) => {
    setLastRoundIds([]);
    if (selected.includes(id)) {
      setSelected((prev) => prev.filter((x) => x !== id));
      setStatus('Edge removed.');
      return;
    }
    const e = edges[id];
    if (graphState.dsu.find(e.u) === graphState.dsu.find(e.v)) {
      setStatus(`Edge (${e.u}, ${e.v}) creates a cycle.`);
      return;
    }
    const next = [...selected, id];
    setSelected(next);
    const nextDsu = buildDsu(NODES.length);
    let w = 0;
    for (const eid of next) {
      nextDsu.union(edges[eid].u, edges[eid].v);
      w += edges[eid].w;
    }
    const comps = new Set(NODES.map((n) => nextDsu.find(n.id))).size;
    if (comps === 1) {
      setStatus(
        w === optimalWeight
          ? `Spanning tree complete at optimal weight ${w}.`
          : `Spanning tree complete (weight ${w}; optimal is ${optimalWeight}).`,
      );
    } else {
      setStatus(
        `Added (${e.u}, ${e.v}) weight ${e.w}. ${comps} components left.`,
      );
    }
  };

  /**
   * Run one parallel Borůvka round: every component picks its minimum outgoing
   * edge simultaneously, followed by a single bulk merge step.
   */
  const stepBoruvka = () => {
    if (graphState.complete) return;
    const dsu = buildDsu(NODES.length);
    for (const id of selected) {
      dsu.union(edges[id].u, edges[id].v);
    }

    // Phase 1 (parallel per rank): cheapest outgoing edge for every component
    const cheapest = new Map<number, Edge>();
    for (const e of edges) {
      const ru = dsu.find(e.u);
      const rv = dsu.find(e.v);
      if (ru === rv) continue;
      const curU = cheapest.get(ru);
      if (!curU || e.w < curU.w) cheapest.set(ru, e);
      const curV = cheapest.get(rv);
      if (!curV || e.w < curV.w) cheapest.set(rv, e);
    }

    // Phase 2 (bulk collective merge): add all unique chosen edges
    const added: number[] = [];
    const nextSelected = [...selected];
    for (const e of cheapest.values()) {
      if (dsu.union(e.u, e.v)) {
        nextSelected.push(e.id);
        added.push(e.id);
      }
    }

    const nextRound = round + 1;
    const remaining = new Set(NODES.map((n) => dsu.find(n.id))).size;
    setSelected(nextSelected);
    setLastRoundIds(added);
    setRound(nextRound);
    setStatus(
      remaining === 1
        ? `Round ${nextRound}: merged ${added.length} edge${added.length === 1 ? '' : 's'} in parallel. MST done.`
        : `Round ${nextRound}: merged ${added.length} edges in parallel (${remaining} components left).`,
    );
  };

  const reset = (newSeed?: number) => {
    if (newSeed !== undefined) setSeed(newSeed);
    setSelected([]);
    setLastRoundIds([]);
    setRound(0);
    setStatus('Click edges manually or step Borůvka rounds.');
  };

  return (
    <div className="space-y-5">
      <p className="text-[14px] leading-relaxed text-ink-2">
        Step through parallel Borůvka rounds or click edges to build a minimum
        spanning tree across 4 MPI ranks. Each round picks the cheapest outgoing
        edge for every component simultaneously.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={stepBoruvka}
          disabled={graphState.complete}
          className="cursor-pointer border-2 border-ink bg-accent px-3.5 py-1.5 font-mono text-[12px] text-paper hover:bg-ink disabled:cursor-not-allowed disabled:opacity-45"
        >
          {graphState.complete
            ? 'MST complete'
            : `Step Borůvka (round ${round + 1})`}
        </button>
        <button
          type="button"
          onClick={() => reset()}
          className="cursor-pointer border-2 border-ink bg-paper px-3 py-1.5 font-mono text-[12px] text-ink hover:bg-paper-2"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={() => reset(seed + 17)}
          className="cursor-pointer border-2 border-ink bg-paper px-3 py-1.5 font-mono text-[12px] text-ink hover:bg-paper-2"
        >
          New weights
        </button>
        <div className="ml-auto flex items-center gap-2 font-mono text-[10.5px] text-ink-3">
          {[0, 1, 2, 3].map((r) => (
            <span key={r} className="inline-flex items-center gap-1">
              <span
                className="inline-block h-2.5 w-2.5"
                style={{ backgroundColor: RANK_COLORS[r] }}
              />
              R{r}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <div className="border-2 border-ink bg-paper p-2">
          <svg viewBox="0 0 100 92" className="block h-64 w-full select-none">
            {edges.map((e) => {
              const a = NODES[e.u];
              const b = NODES[e.v];
              const isPicked = selected.includes(e.id);
              const isFresh = lastRoundIds.includes(e.id);
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              return (
                <g
                  key={e.id}
                  onClick={() => toggleEdge(e.id)}
                  className="cursor-pointer"
                >
                  {/* Generous transparent hit area for easy edge clicking */}
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="transparent"
                    strokeWidth={5}
                  />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={
                      isFresh ? '#c2470b' : isPicked ? '#171512' : '#d2c9b8'
                    }
                    strokeWidth={isPicked ? 2.1 : 1.0}
                  />
                  <rect
                    x={mx - 3.6}
                    y={my - 2.8}
                    width={7.2}
                    height={5.6}
                    fill={
                      isFresh ? '#c2470b' : isPicked ? '#171512' : '#f6f3ec'
                    }
                    stroke={isPicked ? '#171512' : '#b8b0a1'}
                    strokeWidth={0.45}
                  />
                  <text
                    x={mx}
                    y={my + 1.1}
                    textAnchor="middle"
                    fill={isPicked ? '#fbf9f3' : '#4a463f'}
                    fontSize={3}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {e.w}
                  </text>
                </g>
              );
            })}

            {NODES.map((n) => (
              <g key={n.id}>
                <rect
                  x={n.x - 4.4}
                  y={n.y - 4.4}
                  width={8.8}
                  height={8.8}
                  fill={RANK_COLORS[n.rank]}
                  stroke="#171512"
                  strokeWidth={0.9}
                />
                <text
                  x={n.x}
                  y={n.y + 1.2}
                  textAnchor="middle"
                  fill="#fbf9f3"
                  fontSize={3.4}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {n.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="flex flex-col justify-between gap-4 border-2 border-ink bg-paper-2 p-3.5 font-mono">
          <div className="space-y-3">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-ink-3">
                Components
              </div>
              <div className="mt-0.5 font-serif text-4xl leading-none text-ink">
                {graphState.components}
                <span className="font-mono text-xs text-ink-3">
                  {' '}
                  / {NODES.length}
                </span>
              </div>
            </div>
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-ink-3">
                Tree weight
              </div>
              <div className="mt-0.5 text-xl text-ink">
                {graphState.weight}
                <span className="text-[11px] text-ink-3">
                  {' '}
                  (opt {optimalWeight})
                </span>
              </div>
            </div>
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-ink-3">
                Parallel rounds
              </div>
              <div className="mt-0.5 text-lg text-ink">{round}</div>
            </div>
          </div>

          <p className="border-l-2 border-accent pl-2 text-[10.5px] leading-relaxed text-ink-2">
            {status}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3 font-mono text-[11px] text-ink-3">
        <span>
          Measured on 40k dense vertices: 12.9× speedup (32 MPI ranks × 2
          threads, mmap I/O).
        </span>
        <a
          href="https://github.com/MaiDormo/parallel-mst"
          target="_blank"
          rel="noreferrer"
          className="text-ink underline decoration-rule underline-offset-4 hover:text-accent"
        >
          parallel-mst source ↗
        </a>
      </div>
    </div>
  );
};
