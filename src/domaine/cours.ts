import { estJour, plusJours } from './dates';
import { normaliser, propre } from './texte';

export const CLASSES = ['CM1', 'CM2', '6e', '5e', '4e', '3e', '2nde', '1re', 'Tle'];
export const PLACES_FORMATION = 10;

export type Presence = 'present' | 'retard' | 'absent';
export type Assiduite = 'tres_bien' | 'bien' | 'faible';
export type Periode = { debut: string; fin: string };

/** Le nom et la classe suffisent. Le reste est facultatif. */
export type Eleve = {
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
export type Cours = {
  /** Une classe existe dès qu'elle a ses dates de début et de fin. */
  periodes: Record<string, Periode>;
  eleves: Eleve[];
  suivis: Record<string, Record<string, Suivi>>;
};

/** Le premier du lycée, qui reçoit la première place. */
export type Premier = {
  nom: string;
  classe: string;
  etablissement: string;
  moyenne: number | null;
  telephone: string;
  tuteur: string;
  /** Somme offerte, en FCFA. */
  prime: number | null;
};

/** Un changement fait par un enseignant. Rejoué deux fois, il donne le même résultat. */
export type Changement = { id: string } & (
  | { type: 'periode'; classe: string; periode: Periode | null }
  | { type: 'eleve'; eleve: Eleve }
  | { type: 'retirer'; eleveId: string }
  | { type: 'suivi'; eleveId: string; jour: string; suivi: Suivi | null }
);

export const PRESENCES: { cle: Presence; nom: string }[] = [
  { cle: 'present', nom: 'Présent' }, { cle: 'retard', nom: 'Retard' }, { cle: 'absent', nom: 'Absent' },
];
export const ASSIDUITES: { cle: Assiduite; nom: string; points: number }[] = [
  { cle: 'tres_bien', nom: 'Très bien', points: 3 }, { cle: 'bien', nom: 'Bien', points: 2 }, { cle: 'faible', nom: 'Faible', points: 1 },
];

export const coursVide = (): Cours => ({ periodes: {}, eleves: [], suivis: {} });

const sans = <T,>(table: Record<string, T>, cle: string) => Object.fromEntries(Object.entries(table).filter(([k]) => k !== cle));

/** Rend une nouvelle copie : l'ancienne ne change jamais. */
export function appliquer(c: Cours, x: Changement): Cours {
  switch (x.type) {
    case 'periode':
      return { ...c, periodes: x.periode ? { ...c.periodes, [x.classe]: x.periode } : sans(c.periodes, x.classe) };
    case 'eleve': {
      const connu = c.eleves.some((e) => e.id === x.eleve.id);
      return { ...c, eleves: connu ? c.eleves.map((e) => (e.id === x.eleve.id ? x.eleve : e)) : [...c.eleves, x.eleve] };
    }
    case 'retirer':
      return { ...c, eleves: c.eleves.filter((e) => e.id !== x.eleveId), suivis: sans(c.suivis, x.eleveId) };
    case 'suivi': {
      // Un élève retiré par un collègue ne revient pas.
      if (!c.eleves.some((e) => e.id === x.eleveId)) return c;
      const jours = sans(c.suivis[x.eleveId] ?? {}, x.jour);
      return { ...c, suivis: { ...c.suivis, [x.eleveId]: x.suivi ? { ...jours, [x.jour]: x.suivi } : jours } };
    }
  }
}

/** Un nouveau changement remplace celui qui attend déjà pour la même chose. */
export function cleChangement(x: Changement): string {
  switch (x.type) {
    case 'periode': return `periode|${x.classe}`;
    case 'eleve': return `eleve|${x.eleve.id}`;
    case 'retirer': return `retirer|${x.eleveId}`;
    case 'suivi': return `suivi|${x.eleveId}|${x.jour}`;
  }
}

export function verifierPeriode(p: Periode): string | null {
  if (!estJour(p.debut) || !estJour(p.fin)) return 'Choisissez la date de début et la date de fin.';
  return p.fin < p.debut ? 'La date de fin doit suivre la date de début.' : null;
}

/** Les règles de la base. Rend le problème, ou null. */
export function verifier(c: Cours, x: Changement, aujourdhui: string): string | null {
  switch (x.type) {
    case 'retirer': return null;
    case 'periode':
      if (!CLASSES.includes(x.classe)) return `La classe ${x.classe} n'existe pas.`;
      if (x.periode) return verifierPeriode(x.periode);
      return c.eleves.some((e) => e.classe === x.classe) ? `La classe ${x.classe} contient encore des élèves.` : null;
    case 'eleve':
      if (!propre(x.eleve.nom) || x.eleve.nom.length > 80) return "Le nom de l'élève n'est pas valable.";
      return c.periodes[x.eleve.classe] ? null : `La classe ${x.eleve.classe} n'a pas encore de dates.`;
    case 'suivi': {
      const eleve = c.eleves.find((e) => e.id === x.eleveId);
      if (!eleve || !x.suivi) return null;
      const p = c.periodes[eleve.classe];
      if (!estJour(x.jour) || x.jour > aujourdhui || !p || x.jour < p.debut || x.jour > p.fin) return 'Ce jour est en dehors des dates du cours.';
      const s = x.suivi;
      if (!PRESENCES.some((q) => q.cle === s.presence)) return 'Présence inconnue.';
      if (s.note !== null && !(s.note >= 0 && s.note <= 20)) return 'La note va de 0 à 20.';
      return s.remarque.length > 200 ? 'La remarque est trop longue.' : null;
    }
  }
}

/** Du début des cours jusqu'à aujourd'hui, ou jusqu'à la fin si elle est passée. */
export function joursOuverts(p: Periode | undefined, aujourdhui: string): string[] {
  const jours: string[] = [];
  if (p) for (let j = p.debut; j <= p.fin && j <= aujourdhui; j = plusJours(j, 1)) jours.push(j);
  return jours;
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

export const classesDe = (c: Cours) => CLASSES.filter((x) => c.periodes[x]);

export const elevesDe = (c: Cours, classe: string) =>
  c.eleves.filter((e) => e.classe === classe).sort((a, b) => normaliser(a.nom).localeCompare(normaliser(b.nom)));

/** Si les dates changent, un jour noté en dehors n'est pas effacé, mais il ne compte plus. */
export function suivisDe(c: Cours, e: Eleve): Record<string, Suivi> {
  const p = c.periodes[e.classe];
  return Object.fromEntries(Object.entries(c.suivis[e.id] ?? {}).filter(([j]) => p && j >= p.debut && j <= p.fin));
}

/** Les jours où au moins un élève de la classe a été noté. */
export function joursNotes(c: Cours, classe: string): string[] {
  return [...new Set(c.eleves.filter((e) => e.classe === classe).flatMap((e) => Object.keys(suivisDe(c, e))))].sort();
}

export type Resume = {
  jours: number;
  presents: number;
  retards: number;
  absents: number;
  /** Un jour de cours où l'élève n'a pas été noté : ni présent, ni absent. */
  nonNotes: number;
  /** Présences et retards, en pourcentage des jours de cours. */
  taux: number | null;
  /** De 1 (faible) à 3 (très bien). */
  assiduite: number | null;
  moyenne: number | null;
};

const moyenneDe = (l: number[]) => (l.length ? Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 100) / 100 : null);

export function resumer(c: Cours, e: Eleve, jours = joursNotes(c, e.classe).length): Resume {
  const l = Object.values(suivisDe(c, e));
  const n = (p: Presence) => l.filter((s) => s.presence === p).length;
  return {
    jours, presents: n('present'), retards: n('retard'), absents: n('absent'), nonNotes: Math.max(0, jours - l.length),
    taux: jours ? Math.round((100 * (n('present') + n('retard'))) / jours) : null,
    assiduite: moyenneDe(l.flatMap((s) => (s.assiduite ? [ASSIDUITES.find((a) => a.cle === s.assiduite)!.points] : []))),
    moyenne: moyenneDe(l.flatMap((s) => (s.note === null ? [] : [s.note]))),
  };
}

export const nomAssiduite = (n: number | null) => (n === null ? null : ASSIDUITES.find((a) => a.points === Math.round(n))!.nom);

export type Tri = 'nom' | 'presence' | 'assiduite' | 'note';
export const TRIS: { cle: Tri; nom: string }[] = [
  { cle: 'nom', nom: 'Nom' }, { cle: 'presence', nom: 'Présence' }, { cle: 'assiduite', nom: 'Assiduité' }, { cle: 'note', nom: 'Note' },
];

export type Ligne = { eleve: Eleve; resume: Resume };

/** Tous les élèves avec leurs totaux. Une donnée absente passe à la fin. */
export function lignes(c: Cours, tri: Tri = 'nom'): Ligne[] {
  const jours = Object.fromEntries(CLASSES.map((x) => [x, joursNotes(c, x).length]));
  const valeur = (r: Resume) => ({ nom: 0, presence: r.taux, assiduite: r.assiduite, note: r.moyenne })[tri] ?? -1;
  return c.eleves.map((eleve) => ({ eleve, resume: resumer(c, eleve, jours[eleve.classe]) }))
    .sort((a, b) => valeur(b.resume) - valeur(a.resume) || normaliser(a.eleve.nom).localeCompare(normaliser(b.eleve.nom)));
}
