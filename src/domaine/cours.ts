import { estJour } from './dates';
import { normaliser, propre } from './texte';

export type Presence = 'present' | 'retard' | 'absent';
export type Assiduite = 'tres_bien' | 'bien' | 'faible';

/** Un élève des cours de remise à niveau. Le nom et la classe suffisent, le reste est facultatif. */
export type EleveCours = {
  id: string;
  nom: string;
  classe: string;
  etablissement: string;
  sexe: 'F' | 'G' | null;
  tuteur: string;
};

/** Ce qu'un enseignant note pour un élève et pour un jour. */
export type Suivi = { presence: Presence; assiduite: Assiduite | null; note: number | null; remarque: string; par: string };

/** Les jours sont écrits « 2026-12-21 », au calendrier du Cameroun. */
export type Cours = { eleves: EleveCours[]; suivis: Record<string, Record<string, Suivi>> };

/** Un changement fait par un enseignant. Rejoué deux fois, il donne le même résultat. */
export type ChangementCours = { id: string } & (
  | { type: 'eleve'; eleve: EleveCours }
  | { type: 'retirer'; eleveId: string }
  | { type: 'suivi'; eleveId: string; jour: string; suivi: Suivi | null }
);

export const PRESENCES: { cle: Presence; nom: string }[] = [
  { cle: 'present', nom: 'Présent' }, { cle: 'retard', nom: 'Retard' }, { cle: 'absent', nom: 'Absent' },
];
export const ASSIDUITES: { cle: Assiduite; nom: string; points: number }[] = [
  { cle: 'tres_bien', nom: 'Très bien', points: 3 }, { cle: 'bien', nom: 'Bien', points: 2 }, { cle: 'faible', nom: 'Faible', points: 1 },
];

export const coursVide = (): Cours => ({ eleves: [], suivis: {} });

/** Rend une nouvelle copie : l'ancienne ne change jamais. */
export function appliquer(c: Cours, x: ChangementCours): Cours {
  if (x.type === 'eleve') {
    const connu = c.eleves.some((e) => e.id === x.eleve.id);
    return { ...c, eleves: connu ? c.eleves.map((e) => (e.id === x.eleve.id ? x.eleve : e)) : [...c.eleves, x.eleve] };
  }
  if (x.type === 'retirer') {
    const { [x.eleveId]: _, ...suivis } = c.suivis;
    return { eleves: c.eleves.filter((e) => e.id !== x.eleveId), suivis };
  }
  // Un élève retiré par un collègue ne revient pas.
  if (!c.eleves.some((e) => e.id === x.eleveId)) return c;
  const { [x.jour]: _, ...jours } = c.suivis[x.eleveId] ?? {};
  return { ...c, suivis: { ...c.suivis, [x.eleveId]: x.suivi ? { ...jours, [x.jour]: x.suivi } : jours } };
}

/** Un nouveau changement remplace celui qui attend déjà pour la même chose. */
export const cleChangement = (x: ChangementCours) =>
  x.type === 'eleve' ? `eleve|${x.eleve.id}` : x.type === 'retirer' ? `retirer|${x.eleveId}` : `suivi|${x.eleveId}|${x.jour}`;

/** Le même contrôle sert au téléphone et à la base. Rend le problème, ou null. */
export function verifierChangement(x: ChangementCours, classes: string[], aujourdhui: string): string | null {
  if (x.type === 'retirer') return null;
  if (x.type === 'eleve') {
    if (!propre(x.eleve.nom) || x.eleve.nom.length > 80) return "Le nom de l'élève n'est pas bon.";
    return classes.includes(x.eleve.classe) ? null : `La classe ${x.eleve.classe} n'est plus proposée.`;
  }
  if (!estJour(x.jour)) return "Ce jour n'existe pas.";
  if (x.jour > aujourdhui) return "Ce jour n'est pas encore arrivé.";
  const s = x.suivi;
  if (!s) return null;
  if (!PRESENCES.some((p) => p.cle === s.presence)) return 'Présence inconnue.';
  if (s.note !== null && !(s.note >= 0 && s.note <= 20)) return 'La note va de 0 à 20.';
  return s.remarque.length > 200 ? 'La remarque est trop longue.' : null;
}

/** « 1. Nom Prénom » par ligne, collé ou tapé. */
export const lireNoms = (saisie: string) =>
  saisie.split(/[\r\n;]+/).map((l) => propre(l.replace(/^\s*(\d+\s*[.)\-:]?|[-•*])\s*/, '')).slice(0, 80)).filter(Boolean);

/** « 14,5 » vers 14.5. Vide : null. Faux : undefined. */
export function lireNote(t: string): number | null | undefined {
  if (!t.trim()) return null;
  const n = Number(t.trim().replace(',', '.'));
  return n >= 0 && n <= 20 ? n : undefined;
}

export const elevesDe = (c: Cours, classe: string) =>
  c.eleves.filter((e) => e.classe === classe).sort((a, b) => normaliser(a.nom).localeCompare(normaliser(b.nom)));

/** Les jours où au moins un élève de la classe a été noté. */
export function joursDeClasse(c: Cours, classe: string): string[] {
  const jours = new Set<string>();
  for (const e of c.eleves) if (e.classe === classe) for (const j of Object.keys(c.suivis[e.id] ?? {})) jours.add(j);
  return [...jours].sort();
}

export type ResumeCours = {
  joursClasse: number;
  presents: number;
  retards: number;
  absents: number;
  /** Un jour de cours où l'enseignant a oublié cet élève : ni présent, ni absent. */
  nonNotes: number;
  /** De 1 (faible) à 3 (très bien). */
  assiduite: number | null;
  moyenne: number | null;
};

const moyenneDe = (l: number[]) => (l.length ? Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 100) / 100 : null);

export function resumer(suivis: Record<string, Suivi> | undefined, joursClasse: number): ResumeCours {
  const l = Object.values(suivis ?? {});
  const n = (p: Presence) => l.filter((s) => s.presence === p).length;
  return {
    joursClasse, presents: n('present'), retards: n('retard'), absents: n('absent'), nonNotes: Math.max(0, joursClasse - l.length),
    assiduite: moyenneDe(l.flatMap((s) => (s.assiduite ? [ASSIDUITES.find((a) => a.cle === s.assiduite)!.points] : []))),
    moyenne: moyenneDe(l.flatMap((s) => (s.note === null ? [] : [s.note]))),
  };
}

export const nomAssiduite = (n: number | null) => (n === null ? null : ASSIDUITES.find((a) => a.points === Math.round(n))!.nom);

export function phraseResume(r: ResumeCours): string {
  if (!r.joursClasse) return 'Aucun jour noté';
  const venus = r.presents + r.retards;
  return [`Venu ${venus} jour${venus > 1 ? 's' : ''} sur ${r.joursClasse}`, r.nonNotes ? `${r.nonNotes} non noté${r.nonNotes > 1 ? 's' : ''}` : '',
    r.moyenne === null ? '' : `note ${String(r.moyenne).replace('.', ',')}`].filter(Boolean).join(' · ');
}
