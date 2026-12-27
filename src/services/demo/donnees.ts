import { CLASSES } from '@/domaine/classes';
import type { Cours, Suivi } from '@/domaine/cours';
import { jourDe, plusJours } from '@/domaine/dates';
import type { Element, Enseignant, Identite, Question, Reglages, Statut } from '@/domaine/types';
import { questionsExemple } from './questions';

export type SessionDemo = {
  debut: number;
  fin: number | null;
  /** Ordre des questions et des choix tiré pour cet élève. */
  questions: { id: string; ordre: number[] }[];
  reponses: Record<string, string>;
  score: number | null;
};

export type CandidatDemo = Identite & {
  id: string;
  code: string;
  statut: Statut;
  motif: string | null;
  aCorriger: Element[];
  enseignant: Enseignant | null;
  homonyme: boolean;
  moyenne: number | null;
  inscritLe: string;
  /** Vrai si les images sont rangées sur ce téléphone. Les 30 candidats inventés n'en ont pas. */
  images: boolean;
  quiz: SessionDemo | null;
};

export type BaseDemo = {
  version: 1;
  reglages: Reglages;
  candidats: CandidatDemo[];
  questions: Question[];
  /** Les élèves de ce téléphone. */
  acces: string[];
  codesFaux: { nombre: number; jusqua: number };
  connecte: boolean;
  cours: Cours;
  codeCours: string;
  /** Le code entré sur ce téléphone. */
  accesCours: string | null;
};

export const COMPTE_DEMO = { email: 'demo@exemple.cm', motDePasse: 'demo2026' };
export const CODE_DEMO = '48291373';
export const CODE_COURS = '246810';

const LOTS = "Premier ou première du lycée : une somme d'argent et une formation en IA.\n\n10 autres élèves : une formation en IA.";

/** Huit élèves inventés et cinq jours de cours déjà passés. */
function coursExemple(maintenant: number): Cours {
  const noms: [string, string, 'F' | 'G'][] = [
    ['Exemple-Abbo Aïcha', '1re', 'F'], ['Exemple-Bouba Idriss', '1re', 'G'], ['Exemple-Garga Salomé', '1re', 'F'], ['Exemple-Hamza Moïse', '1re', 'G'],
    ['Exemple-Djara Nadia', 'Tle', 'F'], ['Exemple-Koulagna Paul', 'Tle', 'G'], ['Exemple-Nana Ruth', 'Tle', 'F'], ['Exemple-Yaya Omar', 'Tle', 'G'],
  ];
  const eleves = noms.map(([nom, classe, sexe], i) => ({ id: `exemple-cours-${i + 1}`, nom, classe, sexe, etablissement: 'Lycée Exemple C', tuteur: '' }));
  const suivis: Cours['suivis'] = {};
  eleves.forEach((e, i) => {
    suivis[e.id] = Object.fromEntries([5, 4, 3, 2, 1].map((n): [string, Suivi] => {
      const presence = (i * 3 + n) % 7 === 0 ? 'absent' : (i + n) % 6 === 0 ? 'retard' : 'present';
      return [plusJours(jourDe(maintenant), -n), {
        presence, assiduite: presence === 'absent' ? null : (['tres_bien', 'bien', 'faible'] as const)[(i + n) % 3],
        note: n === 1 && presence !== 'absent' ? 9 + ((i * 5) % 9) : null, remarque: '', par: 'M. Exemple-Nji',
      }];
    }));
  });
  return { eleves, suivis };
}

/** Un téléphone qui a déjà la première version de test garde ses données. */
export function completer(b: BaseDemo, maintenant: number): BaseDemo {
  if (!b.cours) Object.assign(b, { cours: coursExemple(maintenant), codeCours: CODE_COURS, accesCours: null });
  if (b.reglages.prime === undefined) b.reglages.prime = null;
  if (b.reglages.lots.startsWith('EXEMPLE')) b.reglages.lots = LOTS;
  return b;
}


const ELEVES: [prenom: string, nom: string, classe: string][] = [
  ['Aline', 'Exemple-Mballa', 'CM2'], ['Boris', 'Exemple-Tchoua', '6e'], ['Carine', 'Exemple-Ngono', '3e'],
  ['Didier', 'Exemple-Fotso', 'Tle'], ['Estelle', 'Exemple-Abena', 'CM1'], ['Fabrice', 'Exemple-Kamga', '5e'],
  ['Grace', 'Exemple-Ewane', '2nde'], ['Hamadou', 'Exemple-Bello', '4e'], ['Inès', 'Exemple-Djomo', 'CM2'],
  ['Joël', 'Exemple-Essomba', '1re'], ['Kadidja', 'Exemple-Oumarou', '6e'], ['Landry', 'Exemple-Nkoulou', '3e'],
  ['Mireille', 'Exemple-Talla', 'CM1'], ['Noé', 'Exemple-Biya', 'Tle'], ['Olive', 'Exemple-Zanga', '5e'],
  ['Pascal', 'Exemple-Moukouri', '2nde'], ['Rachel', 'Exemple-Simo', '4e'], ['Samuel', 'Exemple-Atangana', 'CM2'],
  ['Thérèse', 'Exemple-Owona', '1re'], ['Ulrich', 'Exemple-Nana', '6e'], ['Vanessa', 'Exemple-Eto', '3e'],
  ['Wilfried', 'Exemple-Manga', 'CM1'], ['Yasmine', 'Exemple-Issa', 'Tle'], ['Zacharie', 'Exemple-Penda', '5e'],
  ['Amina', 'Exemple-Hamidou', '2nde'], ['Bertrand', 'Exemple-Kenfack', '4e'], ['Clarisse', 'Exemple-Meka', 'CM2'],
  ['Daouda', 'Exemple-Sali', '1re'], ['Edith', 'Exemple-Ndongo', '6e'], ['Franck', 'Exemple-Wamba', '3e'],
];

const ECOLES = ['École Exemple A', 'Collège Exemple B', 'Lycée Exemple C'];
const ecoleDe = (classe: string) => ECOLES[['primaire', 'college', 'lycee'].indexOf(CLASSES.find((c) => c.nom === classe)!.niveau)];

const PROFS: Enseignant[] = [
  { nom: 'Mme Exemple-Fouda', etablissement: ECOLES[1], whatsapp: '+237600000901' },
  { nom: 'M. Exemple-Nji', etablissement: ECOLES[2], whatsapp: '+237600000902' },
];

const MOTIF_EXEMPLE = 'La photo du bulletin est floue.';

export function baseDepart(maintenant: number): BaseDemo {
  const questions = questionsExemple();
  const candidats = ELEVES.map(([prenom, nom, classe], i): CandidatDemo => {
    const statut: Statut = i < 18 ? 'valide' : i < 26 ? 'en_attente' : i < 28 ? 'a_corriger' : 'refuse';
    const numero = `+2376000001${String(i + 1).padStart(2, '0')}`;
    const niveau = CLASSES.find((c) => c.nom === classe)!.niveau;
    const prof = niveau === 'college' && i % 2 ? PROFS[0] : niveau === 'lycee' && i % 2 ? PROFS[1] : null;
    const debut = maintenant - 86400_000 + i * 60_000;
    // Les 12 premiers ont déjà un résultat inventé, pour montrer le classement.
    const quiz: SessionDemo | null = i < 12
      ? { debut, fin: debut + (240 + ((i * 37) % 300)) * 1000, questions: [], reponses: {}, score: 9 + ((i * 7) % 11) }
      : null;
    return {
      id: `exemple-${i + 1}`,
      code: i === 12 ? CODE_DEMO : String(20000000 + ((i + 1) * 7654321) % 79999999),
      prenom, nom, classe, etablissement: ecoleDe(classe),
      whatsapp: numero, telephone: numero, tuteur: `+2376000002${String(i + 1).padStart(2, '0')}`,
      statut,
      motif: statut === 'a_corriger' ? MOTIF_EXEMPLE : statut === 'refuse' ? 'Dossier en double.' : null,
      aCorriger: statut === 'a_corriger' ? ['bulletin'] : [],
      enseignant: prof, homonyme: false,
      moyenne: statut === 'valide' ? 12 + ((i * 3) % 13) / 2 : null,
      inscritLe: new Date(maintenant - (31 - i) * 3600_000).toISOString(),
      images: false, quiz,
    };
  });
  return {
    version: 1,
    reglages: {
      nom: 'Jeu Concours EXEMPLE',
      lots: LOTS,
      prime: null,
      reglement:
        "EXEMPLE : écris ici le règlement du concours.\n\n1. Un seul dossier par élève.\n2. Le quiz compte 20 questions. Il dure 10 minutes. Un seul essai.\n3. Le score décide du classement. En cas d'égalité, le plus rapide passe devant.",
      organisateurNom: "EXEMPLE : nom de l'organisateur",
      organisateurWhatsapp: '',
      finInscriptions: null,
      // Pour essayer le compte à rebours : le quiz de démonstration ouvre 15 minutes après la première ouverture.
      quizDebut: new Date(maintenant + 15 * 60_000).toISOString(),
      quizFin: null,
      places: 1000,
      classes: CLASSES,
      inscriptionsOuvertes: true,
      resultatsPublies: false,
    },
    candidats, questions, acces: [],
    codesFaux: { nombre: 0, jusqua: 0 },
    connecte: false,
    cours: coursExemple(maintenant), codeCours: CODE_COURS, accesCours: null,
  };
}
