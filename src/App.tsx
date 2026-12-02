import { useEffect, useState } from 'react';
import { SeedBar } from './components/SeedBar.tsx';
import { randomSeed, readSeedFromUrl, writeSeedToUrl } from './lib/seed.ts';
import { GridMemory } from './modules/grid/GridMemory.tsx';
import { Numerical } from './modules/numerical/Numerical.tsx';
import { OddOneOut } from './modules/odd-one-out/OddOneOut.tsx';
import { RuleGrids } from './modules/rule-grids/RuleGrids.tsx';

const VIEWS = ['numerical', 'odd-one-out', 'rule-grids', 'grid'] as const;
type View = (typeof VIEWS)[number];

const isView = (s: string): s is View => (VIEWS as readonly string[]).includes(s);
const readView = (): View => {
  const hash = window.location.hash.slice(1);
  return isView(hash) ? hash : 'numerical';
};

export function App() {
  const [seed, setSeed] = useState(() => readSeedFromUrl() ?? randomSeed());
  const [view, setView] = useState<View>(readView);

  useEffect(() => {
    writeSeedToUrl(seed);
  }, [seed]);

  useEffect(() => {
    const onHashChange = () => setView(readView());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const tab = (id: View) => ({ href: `#${id}`, 'aria-current': view === id ? ('page' as const) : undefined });

  return (
    <>
      <header className="band">
        <div className="wrap">
          <div className="top">
            <h1>Practice Lab</h1>
            <SeedBar key={seed} seed={seed} onChange={setSeed} />
          </div>
          <p className="lede">
            Timed drills in the formats of common online assessments. Every task is original practice material, generated from the seed,
            not real test content.
          </p>
          <nav className="tabs" aria-label="Practice modules">
            <a {...tab('numerical')}>Numerical</a>
            <a {...tab('odd-one-out')}>Odd one out</a>
            <a {...tab('rule-grids')}>Rule grids</a>
            <a {...tab('grid')}>
              {/* On phones this tab reads "Memory", so it can't be mixed up with "Rule grids". */}
              <span className="lg">Grid memory</span>
              <span className="sm">Memory</span>
            </a>
          </nav>
        </div>
      </header>
      <main>
        <Numerical active={view === 'numerical'} />
        <OddOneOut key={`odd-one-out-${seed}`} seed={seed} active={view === 'odd-one-out'} />
        <RuleGrids key={`rule-grids-${seed}`} seed={seed} active={view === 'rule-grids'} />
        <GridMemory key={`grid-${seed}`} seed={seed} active={view === 'grid'} />
      </main>
      <footer className="band foot">
        <div className="wrap">
          Practice Lab is open source under the MIT licence. The numerical case and all generated tasks are original; timings and formats
          follow public descriptions of the real tests and may differ from them.
        </div>
      </footer>
    </>
  );
}
