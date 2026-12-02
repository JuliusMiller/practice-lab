import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createRng, range, sum } from '../../lib/rng.ts';
import { useKeys } from '../../lib/useKeys.ts';
import { makeLayout, type Layout } from './layout.ts';
import { ROUND_NAMES, makeQuestion, questionText, type Round, type ShapeQuestion } from './patterns.ts';

/** Approximations: the real timings are not published. */
const DOT_MS = 1000;
const QUESTION_MS = 6000;
const recallMs = (dots: number): number => 6000 + 2500 * dots;

interface Spec {
  round: Round;
  dots: number;
}

/** 3 rounds × 3 tasks with 3, 4 and 5 dots. */
const FULL_RUN: readonly Spec[] = ([1, 1, 1, 2, 2, 2, 3, 3, 3] as const).map((round, i) => ({ round, dots: 3 + (i % 3) }));
const QUICK_RUN: readonly Spec[] = [{ round: 1, dots: 3 }];

interface Task {
  spec: Spec;
  layout: Layout;
  /** Hole indexes in the order the dots appear. */
  sequence: number[];
  questions: ShapeQuestion[];
}

interface TaskResult {
  round: Round;
  dots: number;
  holes: number;
  /** Dots recalled in the right hole at the right position. */
  hit: number;
  shapesRight: number;
}

type Phase = 'dot' | 'question' | 'recall';

interface Idle {
  kind: 'idle';
  attempt: number;
  layout: Layout;
}
interface Running {
  kind: 'running';
  /** 1, 2, 3, … Every start is a new attempt with new tasks for this seed. */
  attempt: number;
  plan: readonly Spec[];
  /** Task index within the plan. */
  t: number;
  task: Task;
  phase: Phase;
  /** Dot index within the task. */
  step: number;
  /** One entry per answered or timed-out shape question: right, wrong or null (no answer). */
  shapeAnswers: (boolean | null)[];
  picks: number[];
  results: TaskResult[];
}
interface Finished {
  kind: 'done';
  attempt: number;
  layout: Layout;
  results: TaskResult[];
}
type State = Idle | Running | Finished;

interface Measure {
  width: number;
  height: number;
}

function buildTask(seed: string, attempt: number, t: number, spec: Spec, size: Measure): Task {
  const layout = makeLayout(size.width, size.height, createRng(seed, 'grid', attempt, t, 'layout'));
  const sequence = createRng(seed, 'grid', attempt, t, 'sequence').shuffle(range(layout.pts.length)).slice(0, spec.dots);
  const questions = range(spec.dots).map((j) => makeQuestion(spec.round, createRng(seed, 'grid', attempt, t, 'question', j)));
  return { spec, layout, sequence, questions };
}

const idleLayout = (seed: string, size: Measure): Layout => makeLayout(size.width, size.height, createRng(seed, 'grid', 'idle'));

const phaseKeyOf = (s: State): string => (s.kind === 'running' ? `${s.attempt}:${s.t}:${s.phase}:${s.step}` : s.kind);

function Pattern({ cells, cols, size }: { cells: readonly number[]; cols: number; size: number }) {
  return (
    <div className="pat" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)` }}>
      {cells.map((v, i) => (
        <span key={i} className={v ? 'f' : undefined} style={{ height: size }} />
      ))}
    </div>
  );
}

function Field({ layout, lit, picks, onPick }: { layout: Layout; lit?: number; picks?: number[]; onPick?: (hole: number) => void }) {
  const { W, H, d, pts } = layout;
  return (
    <div className={picks ? 'field' : 'field show'} style={{ width: W, maxWidth: '100%', aspectRatio: `${W} / ${H}` }}>
      {pts.map(([x, y], c) => {
        const order = picks ? picks.indexOf(c) : -1;
        let cls = 'hole';
        if (c === lit) cls += ' lit';
        if (order >= 0) cls += ' on';
        return (
          <button
            key={c}
            type="button"
            className={cls}
            style={{ left: `${((x / W) * 100).toFixed(3)}%`, top: `${((y / H) * 100).toFixed(3)}%`, width: `${((d / W) * 100).toFixed(3)}%` }}
            aria-label={`Hole ${c + 1}`}
            tabIndex={picks ? undefined : -1}
            onClick={onPick ? () => onPick(c) : undefined}
          >
            {order >= 0 ? order + 1 : ''}
          </button>
        );
      })}
    </div>
  );
}

function Question({ q, onAnswer }: { q: ShapeQuestion; onAnswer: (yes: boolean) => void }) {
  return (
    <div className="dq">
      <div className="pair">
        {q.round === 1 && (
          <>
            <Pattern cells={q.left} cols={3} size={24} />
            <span className="axis" />
            <Pattern cells={q.right} cols={3} size={24} />
          </>
        )}
        {q.round === 2 && (
          <>
            <Pattern cells={q.first} cols={4} size={22} />
            <Pattern cells={q.second} cols={4} size={22} />
          </>
        )}
        {q.round === 3 && (
          <>
            <Pattern cells={q.a} cols={4} size={16} />
            <span className="op">{q.plus ? '+' : '−'}</span>
            <Pattern cells={q.b} cols={4} size={16} />
            <span className="op">=</span>
            <Pattern cells={q.c} cols={4} size={16} />
          </>
        )}
      </div>
      <p className="ask">{questionText(q)}</p>
      <div className="yn">
        <button type="button" className="pri" onClick={() => onAnswer(true)}>
          Yes
        </button>
        <button type="button" onClick={() => onAnswer(false)}>
          No
        </button>
      </div>
    </div>
  );
}

function Results({ results }: { results: TaskResult[] }) {
  const total = sum(results.map((r) => r.dots));
  const hits = sum(results.map((r) => r.hit));
  const perfect = results.filter((r) => r.hit === r.dots).length;
  const shapes = sum(results.map((r) => r.shapesRight));
  return (
    <div className="gres">
      <h2>Result</h2>
      <div className="big">
        <div>
          <b>
            {hits} / {total}
          </b>
          dots in the right hole and order
        </div>
        <div>
          <b>
            {perfect} / {results.length}
          </b>
          tasks fully right
        </div>
        <div>
          <b>{total === 0 ? 0 : Math.round((shapes / total) * 100)}%</b>shape questions right
        </div>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Shape question</th>
              <th>Holes</th>
              <th>Dots</th>
              <th>Recalled</th>
              <th>Shapes right</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{ROUND_NAMES[r.round]}</td>
                <td>{r.holes}</td>
                <td>{r.dots}</td>
                <td>{r.hit}</td>
                <td>
                  {r.shapesRight} of {r.dots}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GridMemory({ seed, active }: { seed: string; active: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>(() => ({
    kind: 'idle',
    attempt: 0,
    layout: idleLayout(seed, { width: 820, height: window.innerHeight }),
  }));

  const measure = (): Measure => ({ width: mainRef.current?.clientWidth || 820, height: window.innerHeight });

  // A fresh idle picture sized to the screen whenever the module is shown.
  useLayoutEffect(() => {
    if (!active) return;
    const size = measure();
    setState((s) => (s.kind === 'idle' ? { ...s, layout: idleLayout(seed, size) } : s));
  }, [active, seed]);

  // Leaving the tab mid-run cancels the run.
  useEffect(() => {
    if (!active) setState((s) => (s.kind === 'running' ? { kind: 'idle', attempt: s.attempt, layout: s.task.layout } : s));
  }, [active]);

  function afterQuestion(s: Running, right: boolean | null): State {
    const shapeAnswers = [...s.shapeAnswers, right];
    if (s.step + 1 < s.task.spec.dots) return { ...s, shapeAnswers, phase: 'dot', step: s.step + 1 };
    return { ...s, shapeAnswers, phase: 'recall' };
  }

  function afterRecall(s: Running, size: Measure): State {
    const { task } = s;
    const result: TaskResult = {
      round: task.spec.round,
      dots: task.spec.dots,
      holes: task.layout.pts.length,
      hit: task.sequence.filter((hole, i) => s.picks[i] === hole).length,
      shapesRight: s.shapeAnswers.filter((a) => a === true).length,
    };
    const results = [...s.results, result];
    const t = s.t + 1;
    if (t >= s.plan.length) return { kind: 'done', attempt: s.attempt, layout: task.layout, results };
    return { ...s, t, task: buildTask(seed, s.attempt, t, s.plan[t], size), phase: 'dot', step: 0, shapeAnswers: [], picks: [], results };
  }

  // The phase timer. A timeout only acts on the phase it was set for.
  const onTimeout = useRef<(key: string) => void>(() => {});
  useEffect(() => {
    onTimeout.current = (key) => {
      const size = measure();
      setState((s) => {
        if (s.kind !== 'running' || phaseKeyOf(s) !== key) return s;
        if (s.phase === 'dot') return { ...s, phase: 'question' };
        if (s.phase === 'question') return afterQuestion(s, null);
        return afterRecall(s, size);
      });
    };
  });

  const phaseKey = phaseKeyOf(state);
  const phaseMs =
    state.kind !== 'running'
      ? null
      : state.phase === 'dot'
        ? DOT_MS
        : state.phase === 'question'
          ? QUESTION_MS
          : recallMs(state.task.spec.dots);

  useEffect(() => {
    if (phaseMs === null) return;
    const id = window.setTimeout(() => onTimeout.current(phaseKey), phaseMs);
    return () => window.clearTimeout(id);
  }, [phaseKey, phaseMs]);

  function start(plan: readonly Spec[]) {
    const attempt = state.attempt + 1;
    const task = buildTask(seed, attempt, 0, plan[0], measure());
    setState({ kind: 'running', attempt, plan, t: 0, task, phase: 'dot', step: 0, shapeAnswers: [], picks: [], results: [] });
    stageRef.current?.scrollIntoView({ block: 'start' });
  }

  const answer = (yes: boolean) =>
    setState((s) => (s.kind === 'running' && s.phase === 'question' ? afterQuestion(s, yes === s.task.questions[s.step].yes) : s));

  const pickHole = (hole: number) =>
    setState((s) =>
      s.kind === 'running' && s.phase === 'recall' && s.picks.length < s.task.spec.dots && !s.picks.includes(hole)
        ? { ...s, picks: [...s.picks, hole] }
        : s,
    );

  const undo = () => setState((s) => (s.kind === 'running' && s.phase === 'recall' ? { ...s, picks: s.picks.slice(0, -1) } : s));

  const submit = () => {
    const size = measure();
    setState((s) => (s.kind === 'running' && s.phase === 'recall' ? afterRecall(s, size) : s));
  };

  useKeys(active, (e) => {
    if (state.kind !== 'running') return false;
    const k = e.key.toLowerCase();
    if (state.phase === 'question') {
      if (k === 'y' || e.key === 'ArrowLeft') answer(true);
      else if (k === 'n' || e.key === 'ArrowRight') answer(false);
      else return false;
      return true;
    }
    if (state.phase === 'recall') {
      if (e.key === 'Enter') submit();
      else if (e.key === 'Backspace') undo();
      else return false;
      return true;
    }
    return false;
  });

  let status = 'Ready';
  let content: ReactNode;
  let layout: Layout;
  if (state.kind === 'idle') {
    layout = state.layout;
    content = (
      <div className="dq">
        <Field layout={layout} lit={Math.min(5, layout.pts.length - 1)} />
        <p className="ask">Dots appear one at a time, like the red one above. Remember where and in which order. Every task brings a new layout.</p>
      </div>
    );
  } else if (state.kind === 'done') {
    layout = state.layout;
    status = 'Finished';
    content = <Results results={state.results} />;
  } else {
    const { task, phase, step, t, plan } = state;
    layout = task.layout;
    status =
      phase === 'recall'
        ? `Round ${task.spec.round}: recall ${task.spec.dots} dots`
        : `Round ${task.spec.round}: task ${(t % 3) + 1} of ${Math.min(3, plan.length)}, dot ${step + 1} of ${task.spec.dots}`;
    if (phase === 'dot') content = <Field layout={layout} lit={task.sequence[step]} />;
    else if (phase === 'question') content = <Question key={phaseKey} q={task.questions[step]} onAnswer={answer} />;
    else
      content = (
        <div className="dq">
          <Field layout={layout} picks={state.picks} onPick={pickHole} />
          <p className="ask">
            Click the holes in the order the dots appeared ({state.picks.length} of {task.spec.dots}).
          </p>
          <div className="yn">
            <button type="button" onClick={undo}>
              Undo
            </button>
            <button type="button" className="pri" onClick={submit}>
              Submit
            </button>
          </div>
        </div>
      );
  }

  return (
    <section className="view band" hidden={!active} aria-label="Working memory, grid challenge">
      <div className="wrap">
        <p className="intro">
          A dot flashes in one of the holes scattered over the field, then you answer a quick shape question, then the next dot flashes.
          After 3 to 5 dots, click the holes in the order the dots appeared. The field holds 22 to 30 holes on a laptop (18 to 24 on a
          phone), and their layout changes with every task and every round. Round 1 asks about mirror images, round 2 about rotation,
          round 3 about adding and removing shapes. Keys: Y or ← for yes, N or → for no, Enter to submit, Backspace to undo. Timings
          here are approximations.
        </p>
        <div className="panel gstage" ref={stageRef}>
          <div className="gtop">
            <span className="gstat">
              {status}
              {state.attempt > 0 && <small> · attempt {state.attempt}</small>}
            </span>
            <div className="gctl">
              <button type="button" className="pri" onClick={() => start(FULL_RUN)}>
                Start: 3 rounds, 9 tasks
              </button>
              <button type="button" onClick={() => start(QUICK_RUN)}>
                Quick try: 1 task
              </button>
            </div>
          </div>
          <div className="tbar" aria-hidden="true">
            {phaseMs === null ? (
              <i className={state.kind === 'done' ? 'empty' : undefined} />
            ) : (
              <i key={phaseKey} className="drain" style={{ animationDuration: `${phaseMs}ms` }} />
            )}
          </div>
          <div className="gmain" ref={mainRef} style={{ minHeight: layout.H + 136 }}>
            {content}
          </div>
        </div>
      </div>
    </section>
  );
}
