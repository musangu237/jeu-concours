import type { Enseignant } from '@/domaine/types';
import { ecrireObjet, lireObjet } from '@/plateforme/stockage';

type Memoire = { enseignant: Enseignant; dernier: { etablissement: string; classe: string } | null };
const CLE = 'enseignant';

export const lireEnseignant = () => lireObjet<Memoire>(CLE);

export const garderEnseignant = async (enseignant: Enseignant) =>
  ecrireObjet(CLE, { dernier: null, ...(await lireEnseignant()), enseignant });

export async function garderDernier(dernier: { etablissement: string; classe: string }) {
  const m = await lireEnseignant();
  if (m) await ecrireObjet(CLE, { ...m, dernier });
}
