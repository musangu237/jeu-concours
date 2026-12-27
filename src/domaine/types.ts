export type Niveau = 'primaire' | 'college' | 'lycee';
export type Statut = 'en_attente' | 'a_corriger' | 'valide' | 'refuse';
export type Element = 'photo' | 'bulletin' | 'nom' | 'ecole' | 'numeros';

export type ClasseConcours = { nom: string; niveau: Niveau };

export type Enseignant = { nom: string; etablissement: string; whatsapp: string };

/** Ce que l'élève écrit sur la page d'inscription. Numéros au format international. */
export type Identite = {
  nom: string;
  prenom: string;
  etablissement: string;
  classe: string;
  whatsapp: string;
  telephone: string;
  tuteur: string;
};

/** Adresses locales des trois images déjà réduites. */
export type ImagesDossier = { photo: string; bulletin: string; vignette: string };

export type NouveauDossier = {
  /** Créé sur le téléphone : un dossier renvoyé deux fois ne compte qu'une fois. */
  id: string;
  identite: Identite;
  enseignant: Enseignant | null;
  images: ImagesDossier;
};

export type Resultat = { score: number; total: number; dureeMs: number; rang: number; candidats: number };

/** Un élève vu depuis un téléphone partagé : jamais le bulletin ni les numéros. */
export type EleveVue = {
  id: string;
  code: string;
  nom: string;
  prenom: string;
  etablissement: string;
  classe: string;
  statut: Statut;
  motif: string | null;
  aCorriger: Element[];
  vignette: string | null;
  parEnseignant: boolean;
  quiz: 'a_faire' | 'en_cours' | 'termine';
  /** Rempli seulement quand les résultats sont publiés. */
  resultat: Resultat | null;
};

export type Correction = Partial<Identite> & Partial<ImagesDossier>;

export type Reglages = {
  nom: string;
  lots: string;
  /** Somme pour le premier ou la première du lycée, en FCFA. Null : pas encore décidée. */
  prime: number | null;
  reglement: string;
  organisateurNom: string;
  organisateurWhatsapp: string;
  finInscriptions: string | null;
  quizDebut: string | null;
  quizFin: string | null;
  places: number;
  classes: ClasseConcours[];
  inscriptionsOuvertes: boolean;
  resultatsPublies: boolean;
};

export type Concours = Reglages & { placesRestantes: number; heureServeur: string };

export type QuestionPosee = { id: string; texte: string; choix: { id: string; texte: string }[] };

export type SessionQuiz = {
  fin: string;
  heureServeur: string;
  questions: QuestionPosee[];
  reponses: Record<string, string>;
};

export type LigneClassement = {
  rang: number;
  prenom: string;
  initiale: string;
  etablissement: string;
  score: number;
  total: number;
  dureeMs: number;
};

// --- Organisateur ---

export type Question = { id: string; niveau: Niveau; texte: string; choix: [string, string, string, string]; bonne: number };

export type ResumeCandidat = {
  id: string;
  code: string;
  nom: string;
  prenom: string;
  classe: string;
  etablissement: string;
  statut: Statut;
  homonyme: boolean;
  enseignant: string | null;
  vignette: string | null;
};

export type Candidat = ResumeCandidat & {
  whatsapp: string;
  telephone: string;
  tuteur: string;
  enseignantComplet: Enseignant | null;
  inscritLe: string;
  moyenne: number | null;
  motif: string | null;
  aCorriger: Element[];
  photo: string | null;
  bulletin: string | null;
  resultat: Resultat | null;
};

export type Filtres = {
  recherche?: string;
  statut?: Statut | null;
  classe?: string | null;
  etablissement?: string | null;
  enseignant?: string | null;
};

export type TableauDeBord = {
  inscrits: number;
  aVerifier: number;
  valides: number;
  placesRestantes: number;
  questions: Record<Niveau, number>;
};

export type Decision =
  | { type: 'valider'; moyenne: number | null }
  | { type: 'corriger'; elements: Element[]; motif: string }
  | { type: 'refuser'; motif: string };

export type LigneExport = Omit<Candidat, 'photo' | 'bulletin' | 'vignette'> & { niveau: Niveau | null };

export const NIVEAUX: { cle: Niveau; nom: string }[] = [
  { cle: 'primaire', nom: 'Primaire' },
  { cle: 'college', nom: 'Collège' },
  { cle: 'lycee', nom: 'Lycée' },
];

export const ELEMENTS: { cle: Element; nom: string }[] = [
  { cle: 'photo', nom: "Photo de l'élève" },
  { cle: 'bulletin', nom: 'Bulletin' },
  { cle: 'nom', nom: 'Nom et prénom' },
  { cle: 'ecole', nom: 'Établissement et classe' },
  { cle: 'numeros', nom: 'Numéros' },
];

export const STATUTS: Record<Statut | 'a_envoyer', string> = {
  a_envoyer: 'À envoyer',
  en_attente: 'En attente',
  a_corriger: 'À corriger',
  valide: 'Validé',
  refuse: 'Refusé',
};
