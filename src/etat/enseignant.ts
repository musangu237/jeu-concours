import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { joursOuverts, type Suivi } from '@/domaine/cours';
import { jourDe } from '@/domaine/dates';
import { uuid } from '@/plateforme/hasard';
import { ecouterReseau, enLigne } from '@/plateforme/reseau';
import { ecrire, lire } from '@/plateforme/stockage';
import { service } from '@/services/enseignant';
import { FileCours } from './file-cours';

export const file = new FileCours({ lire, ecrire, service, uuid, enLigne });
export const useCours = () => useSyncExternalStore(file.ecouter, file.lire, file.lire);

/** Le nom de l'enseignant, demandé une seule fois. `undefined` : pas encore lu. */
let nom: string | null | undefined;
const ecouteurs = new Set<() => void>();
const prevenir = () => ecouteurs.forEach((f) => f());
const ecouterNom = (f: () => void) => {
  ecouteurs.add(f);
  return () => void ecouteurs.delete(f);
};
const lireNom = () => nom;
export const useNom = () => useSyncExternalStore(ecouterNom, lireNom, lireNom);

export async function garderNom(n: string) {
  nom = n;
  prevenir();
  await ecrire('enseignant:nom', n);
}

/** Envoie les changements au démarrage, au retour du réseau et au retour dans l'application. */
export function useSynchronisation() {
  useEffect(() => {
    const synchroniser = () => void file.synchroniser();
    lire('enseignant:nom').catch(() => null).then((n) => { nom ??= n; prevenir(); });
    void file.charger().then(synchroniser);
    const finReseau = ecouterReseau((ok) => ok && synchroniser());
    const app = AppState.addEventListener('change', (e) => e === 'active' && synchroniser());
    const minuterie = setInterval(() => file.lire().aEnvoyer && synchroniser(), 30_000);
    return () => {
      finReseau();
      app.remove();
      clearInterval(minuterie);
    };
  }, []);
}

// Lu à chaque affichage : une page laissée ouverte change de jour au prochain toucher.
export const aujourdhui = () => jourDe(Date.now());

/** De quoi noter les élèves d'une classe. */
export function useNoter(classe: string) {
  const { cours } = useCours();
  const par = useNom() ?? '';
  const jours = joursOuverts(cours.periodes[classe], aujourdhui());
  const noter = (eleveIds: string[], choisis: string[], x: Partial<Suivi>) =>
    void file.noter(eleveIds.flatMap((eleveId) => choisis.map((jour) => {
      const avant: Suivi = cours.suivis[eleveId]?.[jour] ?? { presence: 'present', assiduite: null, note: null, remarque: '', par };
      return { type: 'suivi' as const, eleveId, jour, suivi: { ...avant, ...x, par } };
    })));
  const effacer = (eleveId: string, jour: string) => void file.noter([{ type: 'suivi', eleveId, jour, suivi: null }]);
  return { cours, jours, noter, effacer };
}
