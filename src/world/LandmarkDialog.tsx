import { lazy, Suspense, useEffect, useState } from 'react';
import { Config } from '../types';
import { KAIROS_FOOTBALL } from '../data/kairosFootball';
import { SegmentTimeline } from '../components/ui/SegmentTimeline';
import { Bullets } from '../components/ui/Bullets';
import { Tags } from '../components/ui/Tags';
import { LandmarkId } from './map';

const loadSpMV = () =>
  import('../demos/SpMVLab').then((m) => ({ default: m.SpMVLab }));
const loadHypergraph = () =>
  import('../demos/HypergraphLab').then((m) => ({ default: m.HypergraphLab }));
const loadParallelMST = () =>
  import('../demos/ParallelMSTLab').then((m) => ({
    default: m.ParallelMSTLab,
  }));

const SpMVLab = lazy(loadSpMV);
const HypergraphLab = lazy(loadHypergraph);
const ParallelMSTLab = lazy(loadParallelMST);
const QuorumRingLab = lazy(() =>
  import('../demos/QuorumRingLab').then((m) => ({ default: m.QuorumRingLab })),
);
const StreamMonitor = lazy(() =>
  import('../demos/StreamMonitor').then((m) => ({ default: m.StreamMonitor })),
);

type HpcTab = 'hypergraph' | 'spmv' | 'mst';

interface LandmarkDialogProps {
  landmark: LandmarkId | null;
  config: Config;
  onClose: () => void;
  onSwitchToRead: () => void;
}

const TITLES: Record<LandmarkId, { eyebrow: string; title: string }> = {
  square: { eyebrow: 'Town Square', title: 'Elia Gatti' },
  hpc: {
    eyebrow: 'HPC & GPU Computing',
    title: 'HPC & GPU Lab',
  },
  quorum: {
    eyebrow: 'Distributed Systems',
    title: 'Akka KV store',
  },
  broadcast: {
    eyebrow: 'Work & B.S. Thesis',
    title: 'KAIROS & MPEG-DASH',
  },
  watermark: {
    eyebrow: 'Munich & Trento',
    title: 'Hackathons',
  },
  archive: {
    eyebrow: 'Work, Education & Skills',
    title: 'Archive',
  },
  trail: {
    eyebrow: 'Running',
    title: 'City Run Loop',
  },
};

const LabFallback = ({ tall = false }: { tall?: boolean }) => (
  <div
    className={`flex items-center justify-center border-2 border-ink bg-paper-2 p-6 font-mono text-xs text-ink-3 ${
      tall ? 'min-h-[420px]' : ''
    }`}
  >
    Loading…
  </div>
);

export const LandmarkDialog = ({
  landmark,
  config,
  onClose,
  onSwitchToRead,
}: LandmarkDialogProps) => {
  const [hpcTab, setHpcTab] = useState<HpcTab>('hypergraph');

  useEffect(() => {
    if (!landmark) return;
    if (landmark === 'hpc') {
      // Preload sibling HPC tabs so switching never flashes a fallback or shifts layout
      void loadHypergraph();
      void loadSpMV();
      void loadParallelMST();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [landmark, onClose]);

  if (!landmark) return null;

  const meta = TITLES[landmark];
  const bitmovin = config.experiences.find((e) =>
    e.company.toLowerCase().includes('bitmovin'),
  );
  const dedagroup = config.experiences.find((e) =>
    e.company.toLowerCase().includes('dedagroup'),
  );
  const mpeg = config.projects.find((p) =>
    p.title.toLowerCase().includes('mpeg-dash'),
  );
  const hackathons = config.hackathons;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-start justify-center bg-ink/45 p-4 pt-[5vh] backdrop-blur-[2px] sm:pt-[7vh]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={meta.title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[86dvh] w-full max-w-3xl overflow-y-auto border-[3px] border-ink bg-paper shadow-[6px_6px_0_#171512]"
      >
        {/* Pixel-framed dialog header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b-2 border-ink bg-paper-2 px-5 py-3.5">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-accent">
              {meta.eyebrow}
            </div>
            <h2 className="mt-0.5 font-serif text-2xl leading-tight text-ink sm:text-[1.75rem]">
              {meta.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer border-2 border-ink bg-paper px-2.5 py-1 font-mono text-[11px] text-ink transition-colors hover:bg-ink hover:text-paper"
          >
            ESC
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6">
          {landmark === 'hpc' && (
            <div className="space-y-5">
              <div
                role="tablist"
                aria-label="HPC & GPU projects"
                className="flex flex-wrap gap-2 border-b-2 border-rule pb-4"
              >
                {(
                  [
                    ['hypergraph', 'dist-patoh', 'M.S. Thesis'],
                    ['spmv', 'cuda-SpMV', 'CUDA CSR'],
                    ['mst', 'parallel-mst', 'MPI + OpenMP'],
                  ] as const
                ).map(([key, label, sub]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={hpcTab === key}
                    onClick={() => setHpcTab(key)}
                    className={`cursor-pointer border-2 border-ink px-3 py-1.5 text-left font-mono transition-colors ${
                      hpcTab === key
                        ? 'bg-ink text-paper'
                        : 'bg-paper text-ink hover:bg-paper-2'
                    }`}
                  >
                    <div className="text-[12px] font-medium">{label}</div>
                    <div
                      className={`text-[10px] ${
                        hpcTab === key ? 'text-paper/75' : 'text-ink-3'
                      }`}
                    >
                      {sub}
                    </div>
                  </button>
                ))}
              </div>

              <div className="min-h-[420px]">
                <Suspense fallback={<LabFallback tall />}>
                  {hpcTab === 'hypergraph' && <HypergraphLab />}
                  {hpcTab === 'spmv' && <SpMVLab />}
                  {hpcTab === 'mst' && <ParallelMSTLab />}
                </Suspense>
              </div>
            </div>
          )}

          {landmark === 'quorum' && (
            <Suspense fallback={<LabFallback />}>
              <QuorumRingLab />
            </Suspense>
          )}

          {landmark === 'square' && (
            <div className="space-y-5">
              <p className="font-serif text-xl leading-snug text-ink-2 italic">
                {config.tagline}
              </p>
              <p className="text-[15px] leading-relaxed text-ink-2">
                Playable map of my projects, work, and hackathons. Buildings
                marked <span className="font-mono text-accent">★</span> open
                small interactive demos. Use{' '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToRead();
                  }}
                  className="cursor-pointer font-mono text-ink underline decoration-accent underline-offset-4 hover:text-accent"
                >
                  Read / CV
                </button>{' '}
                for the standard layout.
              </p>
              <div className="border-l-2 border-accent pl-3.5 font-mono text-[12px] text-ink-2">
                Available March 2027 · EU citizen · M.S. CS, University of
                Trento
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={`https://github.com/${config.social.github}`}
                  target="_blank"
                  rel="noreferrer"
                  className="border-2 border-ink bg-ink px-3.5 py-2 font-mono text-[12px] text-paper hover:bg-accent"
                >
                  GitHub ↗
                </a>
                <a
                  href={`https://linkedin.com/in/${config.social.linkedin}`}
                  target="_blank"
                  rel="noreferrer"
                  className="border-2 border-ink bg-paper px-3.5 py-2 font-mono text-[12px] text-ink hover:bg-paper-2"
                >
                  LinkedIn ↗
                </a>
                {config.social.strava && (
                  <a
                    href={`https://www.strava.com/athletes/${config.social.strava}`}
                    target="_blank"
                    rel="noreferrer"
                    className="border-2 border-ink bg-paper px-3.5 py-2 font-mono text-[12px] text-ink hover:bg-paper-2"
                  >
                    Strava ↗
                  </a>
                )}
                <a
                  href={config.resume.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="border-2 border-ink bg-paper px-3.5 py-2 font-mono text-[12px] text-ink hover:bg-paper-2"
                >
                  CV (PDF) ↗
                </a>
                <a
                  href={`mailto:${config.social.email}`}
                  className="border-2 border-ink bg-paper px-3.5 py-2 font-mono text-[12px] text-ink hover:bg-paper-2"
                >
                  Email
                </a>
              </div>
            </div>
          )}

          {landmark === 'broadcast' && (
            <div className="space-y-6">
              <Suspense fallback={<LabFallback />}>
                <StreamMonitor />
              </Suspense>

              {bitmovin && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    {bitmovin.companyLogo && (
                      <img
                        src={bitmovin.companyLogo}
                        alt="Bitmovin logo"
                        className="h-5 w-auto object-contain"
                      />
                    )}
                    {bitmovin.product?.mark && (
                      <img
                        src={bitmovin.product.mark}
                        alt="KAIROS mark"
                        className="h-6 w-6 rounded-[3px] border border-ink/20"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-serif text-xl text-ink">
                      {bitmovin.position} at{' '}
                      <a
                        href={bitmovin.companyLink}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-rule underline-offset-4 hover:text-accent"
                      >
                        {bitmovin.company}
                      </a>
                    </h3>
                    <span className="font-mono text-[11px] text-ink-3">
                      {bitmovin.from} – {bitmovin.to} · {bitmovin.location}
                    </span>
                  </div>
                  {bitmovin.highlights && (
                    <Bullets items={bitmovin.highlights} />
                  )}
                  <div className="pt-1">
                    <SegmentTimeline
                      index={2}
                      data={KAIROS_FOOTBALL}
                      caption={
                        <>
                          KAIROS live football broadcast output.{' '}
                          <a
                            href="https://kairosapp.tech"
                            target="_blank"
                            rel="noreferrer"
                            className="text-ink underline decoration-rule underline-offset-4 hover:text-accent"
                          >
                            Live sample ↗
                          </a>
                        </>
                      }
                    />
                  </div>
                  {bitmovin.technologies && (
                    <Tags items={bitmovin.technologies} />
                  )}
                </div>
              )}

              {mpeg && (
                <div className="space-y-2 border-t-2 border-rule pt-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-serif text-xl text-ink">
                      {mpeg.title}
                    </h3>
                    <span className="font-mono text-[11px] text-ink-3">
                      {mpeg.date}
                    </span>
                  </div>
                  <p className="text-[14px] text-ink-2">{mpeg.context}</p>
                  <Bullets items={mpeg.highlights} />
                  <div className="flex flex-wrap gap-3 pt-2 font-mono text-[12px]">
                    {mpeg.codeUrl && (
                      <a
                        href={mpeg.codeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-rule underline-offset-4 hover:text-accent"
                      >
                        source ↗
                      </a>
                    )}
                    {mpeg.thesisUrl && (
                      <a
                        href={mpeg.thesisUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-rule underline-offset-4 hover:text-accent"
                      >
                        B.S. thesis PDF ↗
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {landmark === 'watermark' && hackathons.length > 0 && (
            <div className="space-y-6">
              {hackathons.map((hack, idx) => {
                const others = hack.team.filter(
                  (name) => name !== 'Elia Gatti',
                );
                return (
                  <div
                    key={hack.title}
                    className={
                      idx > 0
                        ? 'space-y-3 border-t-2 border-rule pt-5'
                        : 'space-y-3'
                    }
                  >
                    {hack.organizerLogo && (
                      <img
                        src={hack.organizerLogo}
                        alt={`${hack.organizer ?? hack.event} logo`}
                        className="h-7 w-auto object-contain"
                      />
                    )}
                    <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11.5px]">
                      {hack.result && (
                        <span className="border-2 border-ink bg-accent px-2 py-0.5 text-paper">
                          {hack.result}
                        </span>
                      )}
                      <span className="text-ink-3">
                        {hack.event}
                        {hack.organizer ? ` · ${hack.organizer}` : ''} ·{' '}
                        {hack.date} · {hack.location}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl text-ink">
                      {hack.title}
                    </h3>
                    <p className="text-[14.5px] leading-relaxed text-ink-2">
                      {hack.description}
                    </p>
                    <Bullets items={hack.highlights} />
                    {others.length > 0 && (
                      <div className="font-mono text-[11px] text-ink-3">
                        Team: with {others.join(', ')}
                      </div>
                    )}
                    <Tags items={hack.techStack} />
                    {hack.codeUrl && (
                      <div className="pt-1">
                        <a
                          href={hack.codeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block border-2 border-ink bg-paper px-3 py-1.5 font-mono text-[12px] text-ink hover:bg-paper-2"
                        >
                          View source ↗
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {landmark === 'archive' && (
            <div className="space-y-6">
              {dedagroup && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-mono text-[10.5px] uppercase tracking-wider text-ink-3">
                      Previous Internship
                    </div>
                    {dedagroup.companyLogo && (
                      <img
                        src={dedagroup.companyLogo}
                        alt="Dedagroup logo"
                        className="h-4 w-auto object-contain"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-serif text-xl text-ink">
                      {dedagroup.position} at {dedagroup.company}
                    </h3>
                    <span className="font-mono text-[11px] text-ink-3">
                      {dedagroup.from} – {dedagroup.to}
                    </span>
                  </div>
                  {dedagroup.highlights && (
                    <Bullets items={dedagroup.highlights} />
                  )}
                </div>
              )}

              <div className="grid gap-5 border-t border-rule pt-4 sm:grid-cols-2">
                <div className="space-y-3">
                  <div className="font-mono text-[10.5px] uppercase tracking-wider text-ink-3">
                    Education
                  </div>
                  {config.educations.map((edu) => (
                    <div key={edu.degree} className="text-[14px]">
                      <div className="font-serif text-[1.15rem] text-ink">
                        {edu.degree}
                      </div>
                      <div className="font-mono text-[11px] text-ink-3">
                        {edu.institution} · {edu.from} – {edu.to}
                      </div>
                      {edu.description && (
                        <p className="mt-1 text-[13px] text-ink-2">
                          {edu.description}
                        </p>
                      )}
                      {edu.score && (
                        <p className="mt-1 font-mono text-[11px] text-ink-3">
                          {edu.score}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 font-mono text-[12px]">
                  <div className="text-[10.5px] uppercase tracking-wider text-ink-3">
                    Skills
                  </div>
                  <div>
                    <span className="text-ink-3">Lang: </span>
                    <span className="text-ink">
                      {config.skills.languages.join(', ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-3">Tools: </span>
                    <span className="text-ink">
                      {config.skills.tools.join(', ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-3">Focus: </span>
                    <span className="text-ink">
                      {config.skills.concepts.join(' · ')}
                    </span>
                  </div>
                  <div className="pt-3 flex flex-wrap gap-2">
                    <a
                      href={config.resume.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="border-2 border-ink bg-accent px-3 py-1.5 text-paper hover:bg-ink"
                    >
                      Download CV ↗
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSwitchToRead();
                      }}
                      className="cursor-pointer border-2 border-ink bg-paper px-3 py-1.5 text-ink hover:bg-paper-2"
                    >
                      Open Read View
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {landmark === 'trail' && (
            <div className="space-y-5">
              <div className="border-2 border-ink bg-paper-2 p-4">
                <div className="flex items-center justify-between font-mono text-[11px] text-ink-3">
                  <span>CITY RUNNING</span>
                  <span className="text-accent">3 RACES</span>
                </div>
                <svg
                  viewBox="0 0 260 64"
                  aria-hidden="true"
                  className="mt-3 block h-16 w-full"
                >
                  {/* Stylized urban running track lanes */}
                  <rect
                    x={14}
                    y={12}
                    width={232}
                    height={40}
                    rx={20}
                    fill="#c98868"
                    stroke="#171512"
                    strokeWidth={2}
                  />
                  <rect
                    x={22}
                    y={20}
                    width={216}
                    height={24}
                    rx={12}
                    fill="#b6c19e"
                    stroke="#fcfaf4"
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                  />
                  <line
                    x1={130}
                    y1={12}
                    x2={130}
                    y2={20}
                    stroke="#fcfaf4"
                    strokeWidth={3}
                  />
                  <circle cx={130} cy={16} r={2.5} fill="#171512" />
                </svg>
                <p className="mt-2 font-mono text-[11px] text-ink-3">
                  Step onto the track outside to jog.
                </p>
              </div>

              <p className="text-[15px] leading-relaxed text-ink-2">
                City runner. Three races completed so far; mostly road loops and
                Strava logs.
              </p>

              {config.social.strava && (
                <a
                  href={`https://www.strava.com/athletes/${config.social.strava}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block border-2 border-ink bg-accent px-4 py-2 font-mono text-[12px] text-paper hover:bg-ink"
                >
                  Strava ↗
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
