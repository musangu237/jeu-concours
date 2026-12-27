import { useCallback, useState } from 'react';
import { useDialogue } from '@/composants/dialogue';
import { service } from '@/services/admin';
import { messageDe, useCharge } from './crochets';

const charger = () => service.donnees();
export const useDonnees = () => useCharge(charger);

/** Un seul toucher à la fois, et l'erreur s'affiche. */
export function useAction() {
  const demander = useDialogue();
  const [occupe, setOccupe] = useState<string | null>(null);
  const lancer = useCallback(async (nom: string, action: () => Promise<unknown>): Promise<boolean> => {
    setOccupe(nom);
    try {
      await action();
      return true;
    } catch (e) {
      await demander({ titre: messageDe(e), non: null });
      return false;
    } finally {
      setOccupe(null);
    }
  }, [demander]);
  return { occupe, lancer };
}
