import type { Suivi } from '@/domaine/cours';
import { jourDe } from '@/domaine/dates';
import { useDonnees, fileCours, useCours } from './donnees';
import { useCharge } from './crochets';
import { lireEnseignant } from './enseignant';

const charger = async () => ({ enseignant: (await lireEnseignant())?.enseignant ?? null });

/** De quoi noter les élèves, avec le nom de l'enseignant et le jour du Cameroun. */
export function useNoter() {
  const { cours } = useCours();
  const { donnees } = useCharge(charger);
  const aujourdhui = useAujourdhui();
  const par = donnees?.enseignant?.nom ?? '';
  const noter = (eleveIds: string[], jours: string[], x: Partial<Suivi>) =>
    void fileCours.noter(eleveIds.flatMap((eleveId) => jours.map((jour) => {
      const avant: Suivi = cours.suivis[eleveId]?.[jour] ?? { presence: 'present', assiduite: null, note: null, remarque: '', par };
      return { type: 'suivi' as const, eleveId, jour, suivi: { ...avant, ...x, par } };
    })));
  const effacer = (eleveId: string, jours: string[]) => void fileCours.noter(jours.map((jour) => ({ type: 'suivi', eleveId, jour, suivi: null })));
  return { cours, aujourdhui, noter, effacer };
}

export function useAujourdhui() {
  const { decalage } = useDonnees();
  // Lu à chaque affichage : une page laissée ouverte change de jour toute seule au prochain toucher.
  // eslint-disable-next-line react-hooks/purity
  return jourDe(Date.now() + decalage);
}
