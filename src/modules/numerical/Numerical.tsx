import { useEffect, useRef, useState } from 'react';
import { Clock } from '../../components/Clock.tsx';
import { ModeButtons } from '../../components/ModeButtons.tsx';
import { useCountdown, type Timer } from '../../lib/useCountdown.ts';
import { useKeys } from '../../lib/useKeys.ts';
import { SHEETS } from './data.ts';
import { DataSheet } from './DataSheet.tsx';
import { ANSWER_LABEL, COMPACT_COUNT, STATEMENTS, type Answer } from './statements.ts';

type Mode = 'practice' | 'full' | 'compact';

const MODES: readonly { id: Mode; label: string; ms: number | null; count: number }[] = [
  { id: 'practice', label: 'Practice with feedback', ms: null, count: STATEMENTS.length },
  { id: 'full', label: 'Timed: 12 min, 37', ms: 12 * 60_000, count: STATEMENTS.length },
  { id: 'compact', label: 'Timed: 6 min, 18', ms: 6 * 60_000, count: COMPACT_COUNT },
];

const ANSWERS: readonly Answer[] = ['T', 'F', 'C'];

const blank = (n: number): (Answer | null)[] => Array.from({ length: n }, () => null);

export function Numerical({ active }: { active: boolean }) {
  const [mode, setMode] = useState<Mode>('practice');
  const [answers, setAnswers] = useState<(Answer | null)[]>(() => blank(STATEMENTS.length));
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const [timer, setTimer] = useState<Timer | null>(null);
  const [sheet, setSheet] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);

  const items = mode === 'compact' ? STATEMENTS.slice(0, COMPACT_COUNT) : STATEMENTS;
  const practice = mode === 'practice';

  const finish = () => {
    setDone(true);
    setTimer(null);
  };
  const remaining = useCountdown(timer, finish);

  useEffect(() => {
    if (done) resultRef.current?.scrollIntoView({ block: 'start' });
  }, [done]);

  function start(next: Mode) {
    const conf = MODES.find((m) => m.id === next) ?? MODES[0];
    setMode(next);
    setAnswers(blank(conf.count));
    setIndex(0);
    setDone(false);
    setTimer(conf.ms === null ? null : { start: Date.now(), ms: conf.ms });
  }

  function answer(value: Answer) {
    if (done || (practice && answers[index] !== null)) return;
    setAnswers((prev) => prev.map((a, i) => (i === index ? value : a)));
    if (!practice && index < items.length - 1) setIndex(index + 1);
  }

  const go = (i: number) => setIndex(Math.max(0, Math.min(items.length - 1, i)));

  useKeys(active, (e) => {
    const k = e.key.toLowerCase();
    if (k === 't' || k === 'f' || k === 'c') answer(k.toUpperCase() as Answer);
    else if (e.key === 'ArrowLeft') go(index - 1);
    else if (e.key === 'ArrowRight') go(index + 1);
    else return false;
    return true;
  });

  const q = items[index];
  const given = answers[index];
  const show = (practice && given !== null) || done;
  const right = answers.filter((a, i) => a !== null && a === items[i].answer).length;
  const wrong = answers.filter((a, i) => a !== null && a !== items[i].answer).length;
  const answered = right + wrong;

  return (
    <section className="view band" hidden={!active} aria-label="Numerical reasoning">
      <div className="wrap">
        <p className="intro">
          Company data sits in six tabs. Judge each statement True, False or Cannot say, using only the data. The full timed run is
          12 minutes for 37 statements; the compact one is 6 minutes for 18. Timed runs score +1 for right, −0.5 for wrong and 0 for
          blank. Keys: T, F, C, and arrows to move.
        </p>
        <div className="bar">
          <ModeButtons modes={MODES} current={mode} onSelect={start} />
          <Clock
            remaining={remaining}
            lowAt={60_000}
            note={practice ? `${right} right of ${answered}` : `${answered} of ${items.length} answered`}
          />
        </div>
        <div className="ncols">
          <div className="panel">
            <div className="stabs" role="group" aria-label="Data sheets">
              {SHEETS.map((name, i) => (
                <button key={name} type="button" aria-pressed={i === sheet} onClick={() => setSheet(i)}>
                  {name}
                </button>
              ))}
            </div>
            <div className="sbody">
              <DataSheet index={sheet} />
            </div>
          </div>
          <div className="panel qcard">
            <p className="qmeta">
              Statement {index + 1} of {items.length}
            </p>
            <p className="qtext">{q.text}</p>
            <div className="ans">
              {ANSWERS.map((v) => {
                const cls = show ? (v === q.answer ? 'right' : v === given ? 'wrong' : undefined) : undefined;
                return (
                  <button
                    key={v}
                    type="button"
                    className={cls}
                    aria-pressed={given === v}
                    disabled={done || (practice && given !== null)}
                    onClick={() => answer(v)}
                  >
                    {ANSWER_LABEL[v]}
                  </button>
                );
              })}
            </div>
            <p className="fb" aria-live="polite">
              {show ? (
                <>
                  {given === null ? (
                    <b className="x">Not answered.</b>
                  ) : given === q.answer ? (
                    <b className="r">Correct.</b>
                  ) : (
                    <b className="x">Not quite.</b>
                  )}{' '}
                  Answer: {ANSWER_LABEL[q.answer]}. {q.why} <span className="unit">Data: {SHEETS[q.sheet]} tab.</span>
                </>
              ) : practice ? (
                'Pick an answer to see the explanation.'
              ) : null}
            </p>
            <div className="nav">
              <button type="button" disabled={index === 0} onClick={() => go(index - 1)}>
                Previous
              </button>
              <button type="button" disabled={index === items.length - 1} onClick={() => go(index + 1)}>
                Next
              </button>
              <button type="button" className="pri end" hidden={practice} disabled={done} onClick={finish}>
                Finish
              </button>
            </div>
            <div className="dots" aria-label="Statements">
              {items.map((s, i) => {
                const a = answers[i];
                let cls = i === index ? 'cur' : '';
                if (a !== null) cls += practice || done ? (a === s.answer ? ' ok' : ' no') : ' done';
                return (
                  <button
                    key={i}
                    type="button"
                    className={cls.trim() || undefined}
                    aria-label={`Statement ${i + 1}`}
                    aria-current={i === index ? 'true' : undefined}
                    onClick={() => go(i)}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        {done && (
          <div className="panel res" ref={resultRef}>
            <h2>Result</h2>
            <div className="big">
              <div>
                <b>{(right - wrong / 2).toFixed(1)}</b>score (+1 / −0.5 / 0)
              </div>
              <div>
                <b>{right}</b>right
              </div>
              <div>
                <b>{wrong}</b>wrong
              </div>
              <div>
                <b>{items.length - answered}</b>not answered
              </div>
            </div>
            <p className="unit">
              In the real test you aren’t expected to finish every statement. Accuracy matters, because wrong answers cost points.
            </p>
            <ol className="rev">
              {items.map((s, i) => {
                const a = answers[i];
                return (
                  <li key={i}>
                    <span className={a === null ? 'tag' : a === s.answer ? 'tag ok' : 'tag no'}>
                      {a === null ? 'Blank' : ANSWER_LABEL[a]}
                    </span>
                    {s.text}
                    <br />
                    <span className="unit">
                      Answer: {ANSWER_LABEL[s.answer]}. {s.why}
                    </span>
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
