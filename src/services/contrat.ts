import type {
  Candidat, Concours, Correction, Decision, EleveVue, Filtres, LigneClassement, LigneExport, Niveau,
  NouveauDossier, Question, Reglages, ResumeCandidat, SessionQuiz, TableauDeBord,
} from '@/domaine/types';

export type CodeErreur =
  | 'reseau' // on réessaiera
  | 'complet' | 'ferme' // plus de place, inscriptions fermées
  | 'introuvable' | 'attendre' // code faux, trop de codes faux
  | 'quiz' | 'identifiants' | 'session' | 'donnees';

/** Seule erreur que les services lancent. Le message est écrit pour l'utilisateur. */
export class ErreurService extends Error {
  constructor(public code: CodeErreur, message: string) {
    super(message);
    this.name = 'ErreurService';
  }
}

/**
 * Le seul contrat entre les écrans et les données.
 * Deux versions : `demo` (tout reste sur le téléphone) et `supabase` (phase 3).
 */
export interface DataService {
  readonly mode: 'demo' | 'supabase';
  /** De quoi essayer l'application. Toujours null en production. */
  readonly demonstration: { email: string; motDePasse: string; code: string } | null;

  // Élève et enseignant : aucun compte
  concours(): Promise<Concours>;
  dejaInscrit(e: { nom: string; prenom: string; etablissement: string; classe: string }): Promise<boolean>;
  /** Le même `id` envoyé deux fois rend le même élève. Un homonyme passe, mais il est signalé à l'organisateur. */
  inscrire(dossier: NouveauDossier): Promise<EleveVue>;
  /** Les élèves inscrits sur ce téléphone ou retrouvés avec leur code. */
  mesEleves(): Promise<EleveVue[]>;
  retrouver(code: string): Promise<EleveVue>;
  corriger(id: string, correction: Correction): Promise<EleveVue>;

  demarrerQuiz(id: string): Promise<SessionQuiz>;
  enregistrerReponses(id: string, reponses: Record<string, string>): Promise<void>;
  terminerQuiz(id: string, reponses: Record<string, string>): Promise<void>;
  classement(niveau: Niveau): Promise<LigneClassement[]>;

  // Organisateur
  connecter(email: string, motDePasse: string): Promise<void>;
  deconnecter(): Promise<void>;
  estConnecte(): Promise<boolean>;
  tableauDeBord(): Promise<TableauDeBord>;
  candidats(filtres: Filtres, debut: number, nombre: number): Promise<{ total: number; lignes: ResumeCandidat[] }>;
  choixFiltres(): Promise<{ etablissements: string[]; enseignants: string[] }>;
  candidat(id: string): Promise<Candidat>;
  decider(id: string, decision: Decision): Promise<void>;
  supprimer(id: string): Promise<void>;
  questions(niveau: Niveau): Promise<Question[]>;
  enregistrerQuestion(q: Omit<Question, 'id'> & { id?: string }): Promise<void>;
  supprimerQuestion(id: string): Promise<void>;
  importerQuestions(liste: Omit<Question, 'id'>[]): Promise<number>;
  modifierReglages(r: Reglages): Promise<void>;
  exporter(): Promise<LigneExport[]>;
}
