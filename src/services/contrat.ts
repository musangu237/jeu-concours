import type { Changement, Cours, Premier } from '@/domaine/cours';

/** Seule erreur que les services lancent. Le message est écrit pour l'utilisateur. */
export class ErreurService extends Error {
  constructor(public code: 'reseau' | 'donnees', message: string) {
    super(message);
    this.name = 'ErreurService';
  }
}

/** Application des enseignants : ni compte, ni code. */
export interface ServiceEnseignant {
  cours(): Promise<Cours>;
  /** Un changement refusé ne bloque pas les autres. */
  enregistrer(changements: Changement[]): Promise<{ refus: { id: string; message: string }[] }>;
}

export type DonneesAdmin = { cours: Cours; retenus: string[]; premier: Premier | null };

/** Application de l'administrateur. L'application des enseignants ne contient pas ces fonctions. */
export interface ServiceAdmin {
  donnees(): Promise<DonneesAdmin>;
  /** Retient un élève pour la formation, ou le retire. */
  retenir(eleveId: string, oui: boolean): Promise<void>;
  enregistrerPremier(premier: Premier): Promise<void>;
}
