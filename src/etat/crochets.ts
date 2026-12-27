import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export const messageDe = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Un problème est arrivé. Réessayez.');

/** Charge des données à chaque retour sur la page. `charger` doit venir de useCallback. */
export function useCharge<T>(charger: () => Promise<T>) {
  const [donnees, setDonnees] = useState<T | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [tour, setTour] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let actif = true;
      charger().then(
        (d) => { if (actif) { setDonnees(d); setErreur(null); } },
        (e) => { if (actif) setErreur(messageDe(e)); },
      );
      return () => { actif = false; };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- « tour » relance la lecture
    }, [charger, tour]),
  );
  return { donnees, erreur, recharger: useCallback(() => setTour((t) => t + 1), []) };
}
