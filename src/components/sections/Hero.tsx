import { Config } from '../../types';
import { useReveal } from '../../hooks/useReveal';
import { PILL, PILL_PRIMARY } from '../../lib/styles';

interface HeroProps {
  headline: Config['headline'];
  tagline: Config['tagline'];
  social: Config['social'];
  resume: Config['resume'];
  onSwitchToExplore?: () => void;
}

export const Hero = ({
  headline,
  tagline,
  social,
  resume,
  onSwitchToExplore,
}: HeroProps) => {
  useReveal();

  return (
    <section
      aria-labelledby="hero-heading"
      className="grid gap-10 pt-10 pb-16 lg:grid-cols-12 lg:items-start lg:pt-14 lg:pb-20"
    >
      <div className="lg:col-span-7">
        <h1
          id="hero-heading"
          data-reveal
          className="font-serif text-display text-ink text-balance"
        >
          {headline}
        </h1>

        <p
          data-reveal
          className="mt-5 max-w-[40ch] font-serif text-[1.5rem] leading-snug text-ink-2 italic text-pretty"
        >
          {tagline}
        </p>

        <p data-reveal className="mt-5 font-mono text-meta text-ink-2">
          Available March 2027 · EU citizen
        </p>

        <p
          data-reveal
          className="mt-6 max-w-[42ch] border-l border-accent pl-4 text-[14px] leading-relaxed text-ink-2"
        >
          I work on systems where the implementation choice has visible
          consequences: memory, communication, throughput, failure recovery, or
          latency.
        </p>

        <div
          data-reveal
          className="mt-7 flex flex-wrap gap-2.5 md:mt-9 md:gap-2"
        >
          <a
            href={`https://github.com/${social.github}`}
            target="_blank"
            rel="noreferrer"
            className={PILL_PRIMARY}
          >
            GitHub
          </a>
          <a
            href={`https://linkedin.com/in/${social.linkedin}`}
            target="_blank"
            rel="noreferrer"
            className={PILL}
          >
            LinkedIn
          </a>
          <a
            href={resume.fileUrl}
            target="_blank"
            rel="noreferrer"
            className={PILL}
          >
            CV
          </a>
          <a href={`mailto:${social.email}`} className={PILL}>
            Email
          </a>
        </div>

        {/* Paper only: the Email pill carries no address, and links don't
            click on paper. */}
        <p className="mt-4 hidden font-mono text-[12px] text-ink-2 print:block">
          {social.email}
        </p>
      </div>

      <div
        data-reveal
        className="flex flex-col items-start gap-4 lg:col-span-5 lg:items-end lg:pt-6 print:hidden"
      >
        {onSwitchToExplore && (
          <button
            type="button"
            onClick={onSwitchToExplore}
            className="group w-full max-w-sm cursor-pointer border-2 border-ink bg-paper-2 p-5 text-left shadow-[5px_5px_0_#171512] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#c2470b]"
          >
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-accent">
              <span>Playable map</span>
              <span className="transition-transform group-hover:translate-x-1">
                →
              </span>
            </div>
            <div className="mt-2 font-serif text-[1.85rem] leading-tight text-ink">
              Explore the village
            </div>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
              Interactive demos for hypergraph partitioning, SpMV, parallel MST,
              Akka quorums, and adaptive streaming, alongside work, hackathons,
              and running.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 border-2 border-ink bg-accent px-4 py-2 font-mono text-[12px] text-paper transition-colors group-hover:bg-ink">
              <span>Open map</span>
              <span aria-hidden="true">→</span>
            </div>
          </button>
        )}
      </div>
    </section>
  );
};
