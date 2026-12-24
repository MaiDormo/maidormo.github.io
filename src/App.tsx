import { lazy, Suspense, useEffect, useState } from 'react';
import CONFIG from '../gitprofile.config';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Masthead } from './components/sections/Masthead';
import { Hero } from './components/sections/Hero';
import { Work } from './components/sections/Work';
import { Projects } from './components/sections/Projects';
import { Hackathons } from './components/sections/Hackathons';
import { Background } from './components/sections/Background';
import { Footer } from './components/sections/Footer';
import { ScrollProgress } from './components/ui/ScrollProgress';
import { CommandPalette } from './components/ui/CommandPalette';

const ExploreView = lazy(() =>
  import('./world/ExploreView').then((m) => ({ default: m.ExploreView })),
);

type Mode = 'explore' | 'read';

const READ_HASHES = new Set([
  '#read',
  '#cv',
  '#work',
  '#projects',
  '#hackathons',
  '#background',
]);

const initialMode = (): Mode => {
  if (typeof window === 'undefined') return 'explore';
  if (READ_HASHES.has(window.location.hash.toLowerCase())) return 'read';
  return 'explore';
};

const App = () => {
  const {
    headline,
    tagline,
    social,
    resume,
    projects,
    experiences,
    educations,
    hackathons,
    skills,
  } = CONFIG;

  const [mode, setMode] = useState<Mode>(initialMode);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    if (next === 'read') {
      window.history.replaceState(null, '', '#read');
      window.scrollTo({ top: 0 });
    } else {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
    }
  };

  // Respect direct hash changes (e.g. bookmarking #read / #cv)
  useEffect(() => {
    const onHash = () => {
      if (READ_HASHES.has(window.location.hash.toLowerCase())) setMode('read');
      else if (window.location.hash === '#explore') setMode('explore');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <div id="top" className="relative min-h-screen bg-paper text-ink">
      {mode === 'explore' ? (
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="flex h-[100dvh] items-center justify-center bg-paper-2 font-mono text-xs text-ink-3">
                Loading MaiDormo Valley…
              </div>
            }
          >
            <ExploreView
              config={CONFIG}
              onSwitchToRead={() => switchMode('read')}
              onOpenPalette={() => setPaletteOpen(true)}
            />
          </Suspense>
        </ErrorBoundary>
      ) : (
        <>
          <ScrollProgress />
          <Masthead
            resume={resume}
            onSwitchToExplore={() => switchMode('explore')}
          />

          <div className="relative mx-auto max-w-6xl px-5 md:px-10">
            <Hero
              headline={headline}
              tagline={tagline}
              social={social}
              resume={resume}
              onSwitchToExplore={() => switchMode('explore')}
            />
            <main>
              <ErrorBoundary>
                <Work experiences={experiences} />
              </ErrorBoundary>
              <ErrorBoundary>
                <Projects projects={projects} />
              </ErrorBoundary>
              <ErrorBoundary>
                <Hackathons hackathons={hackathons} />
              </ErrorBoundary>
              <ErrorBoundary>
                <Background educations={educations} skills={skills} />
              </ErrorBoundary>
            </main>
            <Footer onOpenPalette={() => setPaletteOpen(true)} />
          </div>
        </>
      )}

      <CommandPalette
        social={social}
        resume={resume}
        mode={mode}
        onSwitchMode={switchMode}
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
      />
    </div>
  );
};

export default App;
