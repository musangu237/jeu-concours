import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

/** L'heure du serveur, mise à jour chaque seconde. */
export function useMaintenant(decalage: number): number {
  const [n, setN] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setN(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  return n + decalage;
}

export const messageDe = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Un problème est arrivé. Réessaie.');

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
