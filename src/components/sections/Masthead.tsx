import { Config } from '../../types';
import { useActiveSection } from '../../hooks/useActiveSection';
import { PILL } from '../../lib/styles';

interface MastheadProps {
  resume: Config['resume'];
  onSwitchToExplore?: () => void;
}

export const NAV = [
  { id: 'work', label: 'Work' },
  { id: 'projects', label: 'Projects' },
  { id: 'hackathons', label: 'Hackathons' },
  { id: 'background', label: 'Background' },
] as const;

const NAV_IDS = NAV.map((item) => item.id);

/** Sticky hairline masthead: name, section links, and the CV. */
export const Masthead = ({ resume, onSwitchToExplore }: MastheadProps) => {
  const active = useActiveSection(NAV_IDS);
  // The hero already carries the name; the masthead only repeats it once the
  // reader has scrolled past it, like a running header.
  const pastHero = active !== null;

  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-paper/90 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 md:px-10">
        <a
          href="#top"
          aria-hidden={!pastHero}
          tabIndex={pastHero ? 0 : -1}
          className={`font-serif text-[1.375rem] leading-none text-ink transition-opacity duration-300 hover:text-accent ${
            pastHero ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          Elia Gatti
        </a>

        <nav aria-label="Sections" className="flex items-center gap-2">
          <ul className="hidden list-none items-center gap-1 p-0 md:flex">
            {NAV.map(({ id, label }) => {
              const on = active === id;
              return (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    aria-current={on ? 'true' : undefined}
                    className={`rounded-full px-3 py-2 font-mono text-[12.5px] transition-colors hover:text-accent ${
                      on ? 'text-accent' : 'text-ink-2'
                    }`}
                  >
                    {label}
                  </a>
                </li>
              );
            })}
          </ul>
          {onSwitchToExplore && (
            <button
              type="button"
              onClick={onSwitchToExplore}
              className="cursor-pointer rounded-full border border-ink bg-ink px-3 py-1.5 font-mono text-[12px] text-paper transition-colors hover:border-accent hover:bg-accent"
            >
              Explore
            </button>
          )}
          <a
            href={resume.fileUrl}
            target="_blank"
            rel="noreferrer"
            className={PILL}
          >
            CV
          </a>
        </nav>
      </div>
      {/* Mobile section nav: the desktop pills are hidden below md, and the
          command palette needs a keyboard, so phones get a scrollable row. */}
      <nav aria-label="Sections" className="border-t border-rule/70 md:hidden">
        <ul className="mx-auto flex max-w-6xl list-none items-center gap-1 overflow-x-auto p-0 px-3 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV.map(({ id, label }) => {
            const on = active === id;
            return (
              <li key={id} className="shrink-0">
                <a
                  href={`#${id}`}
                  aria-current={on ? 'true' : undefined}
                  className={`inline-flex min-h-[44px] items-center rounded-full px-3 font-mono text-[12.5px] transition-colors hover:text-accent ${
                    on ? 'text-accent' : 'text-ink-2'
                  }`}
                >
                  {label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
};
