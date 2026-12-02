import { useEffect, useRef, useState } from 'react';
import { Clock } from '../../components/Clock.tsx';
import { ModeButtons } from '../../components/ModeButtons.tsx';
import { createRng } from '../../lib/rng.ts';
import { useCountdown, type Timer } from '../../lib/useCountdown.ts';
import { useKeys } from '../../lib/useKeys.ts';
import { FigureSvg } from './Figure.tsx';
import { generateOddOneOutSet, type OddOneOutTask } from './generator.ts';

type Mode = 'practice' | 'timed';

const MODES: readonly { id: Mode; label: string }[] = [
  { id: 'practice', label: 'Practice with feedback' },
  { id: 'timed', label: 'Timed: 20 tasks, 5 min' },
];
const TIMED_MS = 5 * 60_000;

interface Run {
  mode: Mode;
  /** 1, 2, 3, … Every start draws the next set for this seed. */
  setNo: number;
  tasks: OddOneOutTask[];
  picks: (number | null)[];
  index: number;
  done: boolean;
  timer: Timer | null;
}

function newRun(seed: string, mode: Mode, setNo: number): Run {
  const tasks = generateOddOneOutSet(createRng(seed, 'odd-one-out', setNo));
  return {
    mode,
    setNo,
    tasks,
    picks: tasks.map(() => null),
    index: 0,
    done: false,
    timer: mode === 'timed' ? { start: Date.now(), ms: TIMED_MS } : null,
  };
}

function pickFigure(r: Run, k: number): Run {
  if (r.done) return r;
  const picks = r.picks.map((p, i) => (i === r.index ? k : p));
  if (r.mode === 'practice') return r.picks[r.index] === null ? { ...r, picks } : r;
  if (r.index < r.tasks.length - 1) return { ...r, picks, index: r.index + 1 };
  return { ...r, picks, done: true, timer: null };
}

const finishRun = (r: Run): Run => (r.done ? r : { ...r, done: true, timer: null });

export function OddOneOut({ seed, active }: { seed: string; active: boolean }) {
  const [run, setRun] = useState<Run>(() => newRun(seed, 'practice', 1));
  const resultRef = useRef<HTMLDivElement>(null);
  const remaining = useCountdown(run.timer, () => setRun(finishRun));

  useEffect(() => {
    if (run.done) resultRef.current?.scrollIntoView({ block: 'start' });
  }, [run.done]);

  const start = (mode: Mode) => setRun(newRun(seed, mode, run.setNo + 1));
  const practice = run.mode === 'practice';
  const task = run.tasks[run.index];
  const given = run.picks[run.index];
  const show = (practice && given !== null) || run.done;
  const canGoOn = practice && given !== null;
  const lastTask = run.index === run.tasks.length - 1;

  const next = () => {
    if (lastTask) start('practice');
    else setRun((r) => ({ ...r, index: r.index + 1 }));
  };

  useKeys(active, (e) => {
    if (/^[1-9]$/.test(e.key)) setRun((r) => pickFigure(r, Number(e.key) - 1));
    else if (e.key === 'Enter' && canGoOn) next();
    else return false;
    return true;
  });

  const right = run.picks.filter((p, i) => p !== null && p === run.tasks[i].odd).length;
  const wrong = run.picks.filter((p, i) => p !== null && p !== run.tasks[i].odd).length;

  return (
    <section className="view band" hidden={!active} aria-label="Inductive reasoning, odd one out">
      <div className="wrap">
        <p className="intro">
          Eight of the nine figures follow one rule. Find the one that doesn’t. Timed mode gives you 20 tasks in 5 minutes, about 15
          seconds each. Rules here include counts, shared shape properties, rotation, alternation and symmetry. Keys: 1 to 9, Enter for
          next.
        </p>
        <div className="bar">
          <ModeButtons modes={MODES} current={run.mode} onSelect={start} />
          <Clock
            remaining={remaining}
            lowAt={30_000}
            note={practice ? `${right} right of ${right + wrong}` : `${right + wrong} of ${run.tasks.length} answered`}
          />
        </div>
        <div className="panel istage">
          <p className="qmeta">
            Task {run.index + 1} of {run.tasks.length} · set {run.setNo}
          </p>
          <h2>Select the figure that doesn’t fit the rule.</h2>
          <div className="row9">
            {task.figures.map((figure, k) => {
              let cls = 'tile';
              if (show) cls += k === task.odd ? ' good' : k === given ? ' bad' : '';
              else if (k === given) cls += ' pick';
              return (
                <button
                  key={`${run.setNo}-${run.index}-${k}`}
                  type="button"
                  className={cls}
                  aria-label={`Figure ${k + 1}`}
                  onClick={() => setRun((r) => pickFigure(r, k))}
                >
                  <span className="n">{k + 1}</span>
                  <FigureSvg figure={figure} />
                </button>
              );
            })}
          </div>
          <p className="fb" aria-live="polite">
            {show && (
              <>
                {given === task.odd ? <b className="r">Correct.</b> : <b className="x">Not quite.</b>} {task.why}
              </>
            )}
          </p>
          <div className="nav">
            <button type="button" className="pri" hidden={!canGoOn} onClick={next}>
              {lastTask ? 'New set' : 'Next task'}
            </button>
            <button type="button" className="end" hidden={practice} disabled={run.done} onClick={() => setRun(finishRun)}>
              Finish
            </button>
          </div>
        </div>
        {run.done && (
          <div className="panel res" ref={resultRef}>
            <h2>Result</h2>
            <div className="big">
              <div>
                <b>{right}</b>right
              </div>
              <div>
                <b>{wrong}</b>wrong
              </div>
              <div>
                <b>{run.tasks.length - right - wrong}</b>not reached
              </div>
            </div>
            <ol className="rev">
              {run.tasks.map((t, i) => {
                const p = run.picks[i];
                return (
                  <li key={i}>
                    <span className={p === null ? 'tag' : p === t.odd ? 'tag ok' : 'tag no'}>
                      {p === null ? 'Blank' : `You picked ${p + 1}`}
                    </span>
                    {t.why}
                    <div className="mini">
                      {t.figures.map((figure, k) => (
                        <div key={k} className={k === t.odd ? 'tile good' : k === p ? 'tile bad' : 'tile'}>
                          <FigureSvg figure={figure} />
                        </div>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
