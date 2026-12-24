/** The rules of Sistema de Disciplina, from its README. */
export type Day = { training: 'yes' | 'rest' | 'no'; cardio: boolean; food: boolean };

export const dayCounts = ({ training, cardio, food }: Day) => food && (training !== 'no' || cardio);

const RANKS = [['RECLUTA', 0], ['GUERRERO', 4], ['ESPARTANO', 11], ['GLADIADOR', 21], ['LEYENDA', 35], ['TITÁN', 50], ['INMORTAL', 75], ['DIOS', 100]] as const;

export function rankFor(streak: number): { name: string; next: string | null; missing: number } {
  const at = RANKS.findLastIndex(([, days]) => streak >= days);
  const next = RANKS[at + 1];
  return { name: RANKS[at]![0], next: next?.[0] ?? null, missing: next ? next[1] - streak : 0 };
}
