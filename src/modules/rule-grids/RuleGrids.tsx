import { useEffect, useRef, useState } from 'react';
import { Clock } from '../../components/Clock.tsx';
import { ModeButtons } from '../../components/ModeButtons.tsx';
import { createRng } from '../../lib/rng.ts';
import { useCountdown, type Timer } from '../../lib/useCountdown.ts';
import { useKeys } from '../../lib/useKeys.ts';
import { ShapeGrid } from './ShapeGrid.tsx';
import { FALLBACK_TASK, generateRuleGridTask, sameArray, type RuleGridTask } from './generator.ts';

type Mode = 'practice' | 'timed';

const MODES: readonly { id: Mode; label: string }[] = [
  { id: 'practice', label: 'Practice with feedback' },
  { id: 'timed', label: 'Timed: 6 min' },
];
const TIMED_MS = 6 * 60_000;

interface Logged {
  task: RuleGridTask;
  picked: number[];
  ok: boolean;
}

interface Run {
  mode: Mode;
  /** 1, 2, 3, … Every start begins the next task sequence for this seed. */
  runNo: number;
  index: number;
  task: RuleGridTask;
  selected: number[];
  log: Logged[];
  showing: boolean;
  done: boolean;
  timer: Timer | null;
}

/** Task `index` of run `runNo`: the same seed always gives the same sequence. */
function taskFor(seed: string, runNo: number, index: number): RuleGridTask {
  for (let attempt = 0; attempt < 10; attempt++) {
    const task = generateRuleGridTask(createRng(seed, 'rule-grids', runNo, index, attempt));
    if (task) return task;
  }
  return FALLBACK_TASK;
}

function newRun(seed: string, mode: Mode, runNo: number): Run {
  return {
    mode,
    runNo,
    index: 0,
    task: taskFor(seed, runNo, 0),
    selected: [],
    log: [],
    showing: false,
    done: false,
    timer: mode === 'timed' ? { start: Date.now(), ms: TIMED_MS } : null,
  };
}

const finishRun = (r: Run): Run => (r.done ? r : { ...r, done: true, timer: null });

export function RuleGrids({ seed, active }: { seed: string; active: boolean }) {
  const [run, setRun] = useState<Run>(() => newRun(seed, 'practice', 1));
  const resultRef = useRef<HTMLDivElement>(null);
  const remaining = useCountdown(run.timer, () => setRun(finishRun));

  useEffect(() => {
    if (run.done) resultRef.current?.scrollIntoView({ block: 'start' });
  }, [run.done]);

  const nextTask = (r: Run): Run => ({ ...r, index: r.index + 1, task: taskFor(seed, r.runNo, r.index + 1), selected: [], showing: false });

  const toggle = (i: number) =>
    setRun((r) => {
      if (r.showing || r.done) return r;
      if (r.selected.includes(i)) return { ...r, selected: r.selected.filter((s) => s !== i) };
      return r.selected.length < 2 ? { ...r, selected: [...r.selected, i] } : r;
    });

  const submit = () =>
    setRun((r) => {
      if (r.selected.length !== 2 || r.showing || r.done) return r;
      const picked = [...r.selected].sort((a, b) => a - b);
      const log = [...r.log, { task: r.task, picked, ok: sameArray(picked, r.task.answer) }];
      return r.mode === 'practice' ? { ...r, log, showing: true } : nextTask({ ...r, log });
    });

  const next = () => setRun((r) => (r.showing && !r.done ? nextTask(r) : r));

  useKeys(active, (e) => {
    if (/^[1-4]$/.test(e.key)) toggle(Number(e.key) - 1);
    else if (e.key === 'Enter') {
      if (run.showing) next();
      else submit();
    } else return false;
    return true;
  });

  const { task, selected, showing, done } = run;
  const practice = run.mode === 'practice';
  const right = run.log.filter((l) => l.ok).length;
  const last = run.log[run.log.length - 1];

  return (
    <section className="view band" hidden={!active} aria-label="Inductive reasoning, rule grids">
      <div className="wrap">
        <p className="intro">
          The two example grids follow one hidden rule about the number, position or arrangement of shapes. Pick the two grids on the
          right that follow the same rule. Timed mode gives you 6 minutes for as many tasks as you can manage. Keys: 1 to 4 to select,
          Enter to submit or continue.
        </p>
        <div className="bar">
          <ModeButtons modes={MODES} current={run.mode} onSelect={(m) => setRun(newRun(seed, m, run.runNo + 1))} />
          <Clock remaining={remaining} lowAt={30_000} note={practice ? `${right} right of ${run.log.length}` : `${run.log.length} submitted`} />
        </div>
        <div className="panel xstage">
          <p className="qmeta">
            Task {run.index + 1} · run {run.runNo}
          </p>
          <div className="xcols">
            <div className="xex">
              <h3>These two follow the rule</h3>
              <div className="xpair">
                {task.examples.map((g, i) => (
                  <div className="xg" key={i}>
                    <ShapeGrid grid={g} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3>Which two also follow it?</h3>
              <div className="x4">
                {task.options.map((g, i) => {
                  let cls = 'xg';
                  if (showing) cls += task.answer.includes(i) ? ' good' : selected.includes(i) ? ' bad' : '';
                  return (
                    <div className="xo" key={`${run.runNo}-${run.index}-${i}`}>
                      <button
                        type="button"
                        className={cls}
                        aria-pressed={selected.includes(i)}
                        aria-label={`Grid ${i + 1}`}
                        onClick={() => toggle(i)}
                      >
                        <ShapeGrid grid={g} />
                      </button>
                      Grid {i + 1}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <p className="fb" aria-live="polite">
            {showing && last ? (
              <>
                {last.ok ? <b className="r">Correct.</b> : <b className="x">Not quite.</b>} Rule: {task.why} The matching grids are{' '}
                {task.answer[0] + 1} and {task.answer[1] + 1}.
              </>
            ) : done ? null : (
              `Select two grids (${selected.length} of 2), then submit.`
            )}
          </p>
          <div className="nav">
            <button type="button" className="pri" hidden={showing || done} disabled={selected.length !== 2} onClick={submit}>
              Submit
            </button>
            <button type="button" className="pri" hidden={!showing || done} onClick={next}>
              Next task
            </button>
            <button type="button" className="end" hidden={practice} disabled={done} onClick={() => setRun(finishRun)}>
              Finish
            </button>
          </div>
        </div>
        {done && (
          <div className="panel res" ref={resultRef}>
            <h2>Result</h2>
            <div className="big">
              <div>
                <b>{right}</b>fully right
              </div>
              <div>
                <b>{run.log.length - right}</b>wrong
              </div>
              <div>
                <b>{run.log.length}</b>submitted
              </div>
            </div>
            <p className="unit">Shaded grids are the examples. Teal marks the right answers, claret your wrong picks.</p>
            <ol className="rev">
              {run.log.map((l, n) => (
                <li key={n}>
                  <span className={l.ok ? 'tag ok' : 'tag no'}>
                    {l.ok ? 'Right' : `You picked ${l.picked[0] + 1} and ${l.picked[1] + 1}`}
                  </span>
                  {l.task.why}
                  <div className="mini6">
                    {l.task.examples.map((g, i) => (
                      <div key={`e${i}`} className="xg ex">
                        <ShapeGrid grid={g} />
                      </div>
                    ))}
                    {l.task.options.map((g, i) => (
                      <div
                        key={`o${i}`}
                        className={l.task.answer.includes(i) ? 'xg good' : l.picked.includes(i) ? 'xg bad' : 'xg'}
                      >
                        <ShapeGrid grid={g} />
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
