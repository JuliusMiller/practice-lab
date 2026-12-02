interface Mode<M extends string> {
  id: M;
  label: string;
}

interface ModeButtonsProps<M extends string> {
  modes: readonly Mode<M>[];
  current: M;
  onSelect: (mode: M) => void;
}

/** Practice / timed switch. Picking a mode always starts a fresh run. */
export function ModeButtons<M extends string>({ modes, current, onSelect }: ModeButtonsProps<M>) {
  return (
    <>
      {modes.map((m) => (
        <button key={m.id} type="button" aria-pressed={m.id === current} onClick={() => onSelect(m.id)}>
          {m.label}
        </button>
      ))}
    </>
  );
}
