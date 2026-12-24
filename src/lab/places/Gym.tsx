import { useEffect, useRef, useState } from 'react';
import { contentOf } from '../../content/places';
import { dayCounts, rankFor, type Day } from './discipline';
import { Links, Panel } from './Panel';

const content = contentOf('gym');
const QUESTIONS: { key: keyof Day; ask: string; answers: [string, Day[keyof Day]][] }[] = [
  { key: 'training', ask: '¿Entrenaste hoy?', answers: [['Sí', 'yes'], ['Descanso', 'rest'], ['No', 'no']] },
  { key: 'cardio', ask: '¿Hiciste cardio?', answers: [['Sí', true], ['No', false]] },
  { key: 'food', ask: '¿Comiste limpio?', answers: [['Sí', true], ['No', false]] },
];

type Props = { streak: number; onDay: (counts: boolean) => void; onClose: () => void };

export default function Gym({ streak, onDay, onClose }: Props) {
  const [day, setDay] = useState<Partial<Day>>({});
  const first = useRef<HTMLButtonElement>(null);
  const step = Object.keys(day).length;
  const question = QUESTIONS[step];
  const rank = rankFor(streak);

  // Each answer replaces the buttons, so focus has to follow.
  useEffect(() => { if (step) first.current?.focus({ preventScroll: true }); }, [step]);

  const answer = (value: Day[keyof Day]) => {
    const next = { ...day, [question!.key]: value };
    setDay(next);
    if (step === QUESTIONS.length - 1) onDay(dayCounts(next as Day));
  };

  return (
    <Panel title={content.title} note="demostración" onClose={onClose}>
      <p className="lead">{content.lead}</p>
      <p className="figure">Racha <strong>{streak} {streak === 1 ? 'día' : 'días'}</strong> <span>{rank.name}</span></p>
      <div aria-live="polite">
        {question ? <h3 id="question">{question.ask}</h3> : (
          <p>
            {dayCounts(day as Day) ? 'El día cuenta.' : 'El día no cuenta y la racha vuelve a cero. Hace falta comer limpio y además entrenar, descansar o hacer cardio.'}
            {' '}{rank.next && `Faltan ${rank.missing} para ${rank.next}.`}
          </p>
        )}
      </div>
      <div className="answers" role="group" aria-labelledby={question && 'question'}>
        {question
          ? question.answers.map(([label, value], i) => (
            <button key={`${step}-${label}`} ref={i ? undefined : first} data-first={i ? undefined : ''} type="button" className={i ? undefined : 'main'} onClick={() => answer(value)}>{label}</button>
          ))
          : <button ref={first} type="button" className="main" onClick={() => setDay({})}>Registrar otro día</button>}
      </div>
      <Links content={content} />
    </Panel>
  );
}
