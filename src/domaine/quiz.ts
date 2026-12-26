import type { ClasseConcours, Niveau, Reglages } from './types';

export const NB_QUESTIONS = 20;
export const DUREE_QUIZ = 10 * 60_000;

export function melanger<T>(liste: readonly T[], hasard: () => number = Math.random): T[] {
  const r = [...liste];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export type Course = { id: string; score: number; dureeMs: number };

/** Score d'abord, puis le temps le plus court. Même score et même temps : même rang. */
export function classer<T extends Course>(courses: T[]): (T & { rang: number })[] {
  const tri = [...courses].sort((a, b) => b.score - a.score || a.dureeMs - b.dureeMs);
  let rang = 0;
  return tri.map((c, i) => {
    const avant = tri[i - 1];
    if (!avant || avant.score !== c.score || avant.dureeMs !== c.dureeMs) rang = i + 1;
    return { ...c, rang };
  });
}

export const niveauDe = (classes: ClasseConcours[], classe: string): Niveau | null =>
  classes.find((c) => c.nom === classe)?.niveau ?? null;

type Dates = Pick<Reglages, 'quizDebut' | 'quizFin'>;

export function etatQuiz(r: Dates, maintenant: number): 'sans_date' | 'avant' | 'ouvert' | 'fini' {
  if (!r.quizDebut) return 'sans_date';
  if (maintenant < Date.parse(r.quizDebut)) return 'avant';
  return r.quizFin && maintenant >= Date.parse(r.quizFin) ? 'fini' : 'ouvert';
}

export const inscriptionsPossibles = (r: Pick<Reglages, 'inscriptionsOuvertes' | 'finInscriptions'>, maintenant: number) =>
  r.inscriptionsOuvertes && (!r.finInscriptions || maintenant < Date.parse(r.finInscriptions));
