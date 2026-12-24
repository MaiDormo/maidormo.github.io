import { useMemo, useState } from 'react';

const NODE_COUNT = 5;

interface OpLog {
  id: number;
  kind: 'READ' | 'WRITE';
  ok: boolean;
  stale?: boolean;
  detail: string;
}

export const QuorumRingLab = () => {
  const [alive, setAlive] = useState<boolean[]>([true, true, true, true, true]);
  const [n, setN] = useState(3);
  const [w, setW] = useState(2);
  const [r, setR] = useState(2);
  /** True highest committed version in the cluster. */
  const [latestVer, setLatestVer] = useState(1);
  /** Per-node stored version so killing/reviving nodes genuinely exposes stale reads! */
  const [nodeVers, setNodeVers] = useState<number[]>([1, 1, 1, 0, 0]);
  const [pulseNodes, setPulseNodes] = useState<number[]>([]);
  const [log, setLog] = useState<OpLog[]>([
    {
      id: 0,
      kind: 'WRITE',
      ok: true,
      detail: 'v1 committed across replicas n0, n1, n2',
    },
  ]);

  const strong = w + r > n;

  const coords = useMemo(
    () =>
      Array.from({ length: NODE_COUNT }, (_, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / NODE_COUNT;
        return {
          x: 50 + Math.cos(ang) * 32,
          y: 50 + Math.sin(ang) * 32,
        };
      }),
    [],
  );

  const toggleNode = (idx: number) => {
    setAlive((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const runOp = (kind: 'READ' | 'WRITE') => {
    const needed = kind === 'WRITE' ? w : r;
    const replicas = Array.from({ length: n }, (_, k) => k % NODE_COUNT);
    const responding = replicas.filter((idx) => alive[idx]);
    const ok = responding.length >= needed;

    setPulseNodes(replicas);
    window.setTimeout(() => setPulseNodes([]), 450);

    if (!ok) {
      setLog((prev) =>
        [
          {
            id: Date.now(),
            kind,
            ok: false,
            detail: `TIMEOUT: only ${responding.length}/${n} alive replicas (need ${kind === 'WRITE' ? 'W' : 'R'}=${needed})`,
          },
          ...prev,
        ].slice(0, 4),
      );
      return;
    }

    if (kind === 'WRITE') {
      const nextVer = latestVer + 1;
      // Only the W (or up to all alive) replicas currently up receive the write
      // When W < alive, writing to the first W alive nodes accurately lets you test W+R <= N staleness!
      const written = responding.slice(0, w);
      setLatestVer(nextVer);
      setNodeVers((prev) =>
        prev.map((v, idx) => (written.includes(idx) ? nextVer : v)),
      );
      setLog((prev) =>
        [
          {
            id: Date.now(),
            kind: 'WRITE' as const,
            ok: true,
            detail: `v${nextVer} acked by ${written.map((i) => `n${i}`).join(', ')} (W=${w})`,
          },
          ...prev,
        ].slice(0, 4),
      );
    } else {
      // Read from R alive replicas (pick lowest-versioned subset if W+R<=N to expose real stale reads!)
      const queried = [...responding]
        .sort((a, b) => nodeVers[a] - nodeVers[b])
        .slice(0, r);
      const returnedVer = Math.max(...queried.map((idx) => nodeVers[idx]));
      const stale = returnedVer < latestVer;
      setLog((prev) =>
        [
          {
            id: Date.now(),
            kind: 'READ' as const,
            ok: true,
            stale,
            detail: stale
              ? `STALE v${returnedVer} (latest v${latestVer}) from ${queried.map((i) => `n${i}`).join(', ')} (W+R <= N)`
              : `v${returnedVer} from ${queried.map((i) => `n${i}`).join(', ')} (R=${r})`,
          },
          ...prev,
        ].slice(0, 4),
      );
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-[14px] leading-relaxed text-ink-2">
        Click nodes to stop or restart them, adjust{' '}
        <span className="font-mono text-ink">N / W / R</span>, and run reads or
        writes to test quorum failure and stale reads.
      </p>

      {/* Controls */}
      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ['N (replicas)', n, setN, 1, NODE_COUNT],
            ['W (write quorum)', w, setW, 1, n],
            ['R (read quorum)', r, setR, 1, n],
          ] as const
        ).map(([label, val, setter, min, max]) => (
          <label
            key={label}
            className="block border-2 border-ink bg-paper-2 px-3 py-2 font-mono text-[11px]"
          >
            <div className="flex justify-between text-ink">
              <span>{label}</span>
              <span className="font-bold">{val}</span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              value={Math.min(val, max)}
              onChange={(e) => {
                const v = Number(e.target.value);
                setter(v);
                if (label.startsWith('N')) {
                  setW((old) => Math.min(old, v));
                  setR((old) => Math.min(old, v));
                }
              }}
              className="mt-1 w-full accent-accent"
            />
          </label>
        ))}
      </div>

      {/* Ring + actions */}
      <div className="grid gap-4 sm:grid-cols-[260px_1fr]">
        <div className="border-2 border-ink bg-paper p-2">
          <svg viewBox="0 0 100 100" className="block h-56 w-full select-none">
            <circle
              cx={50}
              cy={50}
              r={32}
              fill="none"
              stroke="#d9d3c6"
              strokeWidth={1.2}
              strokeDasharray="3 2"
            />
            {coords.map((c, idx) => {
              const inGroup = idx < n;
              const isAlive = alive[idx];
              const pulsing = pulseNodes.includes(idx);
              const ver = nodeVers[idx];
              const lagging = inGroup && isAlive && ver < latestVer;
              return (
                <g
                  key={idx}
                  onClick={() => toggleNode(idx)}
                  className="cursor-pointer"
                >
                  {inGroup && (
                    <line
                      x1={50}
                      y1={50}
                      x2={c.x}
                      y2={c.y}
                      stroke={pulsing ? '#c2470b' : '#d9d3c6'}
                      strokeWidth={pulsing ? 1.8 : 0.8}
                      strokeDasharray={isAlive ? undefined : '2 2'}
                    />
                  )}
                  <rect
                    x={c.x - 8}
                    y={c.y - 8}
                    width={16}
                    height={16}
                    fill={
                      !isAlive ? '#efeae0' : inGroup ? '#171512' : '#736c60'
                    }
                    stroke={pulsing ? '#c2470b' : '#171512'}
                    strokeWidth={pulsing ? 2 : 1.1}
                  />
                  <text
                    x={c.x}
                    y={c.y - 0.5}
                    textAnchor="middle"
                    fill={!isAlive ? '#c2470b' : '#fbf9f3'}
                    fontSize={4}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    n{idx}
                  </text>
                  <text
                    x={c.x}
                    y={c.y + 4.4}
                    textAnchor="middle"
                    fill={
                      !isAlive ? '#c2470b' : lagging ? '#e56527' : '#d9d3c6'
                    }
                    fontSize={2.7}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {!isAlive
                      ? 'DOWN'
                      : inGroup
                        ? ver > 0
                          ? `v${ver}`
                          : 'empty'
                        : 'idle'}
                  </text>
                </g>
              );
            })}
            <text
              x={50}
              y={49}
              textAnchor="middle"
              fill={strong ? '#42563d' : '#c2470b'}
              fontSize={3.6}
              fontFamily="JetBrains Mono, monospace"
            >
              {strong ? 'W+R > N' : 'W+R <= N'}
            </text>
            <text
              x={50}
              y={54}
              textAnchor="middle"
              fill="#736c60"
              fontSize={2.8}
              fontFamily="JetBrains Mono, monospace"
            >
              {strong ? 'strong' : 'eventual'}
            </text>
          </svg>
        </div>

        <div className="flex flex-col justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runOp('WRITE')}
              className="cursor-pointer border-2 border-ink bg-accent px-4 py-2 font-mono text-[12px] text-paper hover:bg-ink"
            >
              PUT key=v{latestVer + 1}
            </button>
            <button
              type="button"
              onClick={() => runOp('READ')}
              className="cursor-pointer border-2 border-ink bg-ink px-4 py-2 font-mono text-[12px] text-paper hover:bg-accent"
            >
              GET key
            </button>
            <button
              type="button"
              onClick={() => setAlive([true, true, true, true, true])}
              className="cursor-pointer border-2 border-ink bg-paper px-3 py-2 font-mono text-[12px] text-ink hover:bg-paper-2"
            >
              Revive all
            </button>
          </div>

          <div className="space-y-1.5 border-2 border-ink bg-paper-2 p-3 font-mono text-[11px]">
            <div className="mb-1 text-[10px] uppercase tracking-wider text-ink-3">
              Coordinator log (replica set: n0..n{n - 1})
            </div>
            {log.map((entry) => (
              <div
                key={entry.id}
                className={`border-l-2 pl-2 ${
                  !entry.ok || entry.stale
                    ? 'border-accent text-accent'
                    : 'border-[#52684d] text-ink'
                }`}
              >
                <span className="font-bold">{entry.kind}</span>: {entry.detail}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3 font-mono text-[11px] text-ink-3">
        <span>
          Built with Java 21 + Akka: consistent hashing, versioned values,
          membership recovery.
        </span>
        <a
          href="https://github.com/MaiDormo/distributed-storage-system"
          target="_blank"
          rel="noreferrer"
          className="text-ink underline decoration-rule underline-offset-4 hover:text-accent"
        >
          source ↗
        </a>
      </div>
    </div>
  );
};
