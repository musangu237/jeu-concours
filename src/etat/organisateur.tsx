import { createContext, use, useCallback, useState } from 'react';
import { useDialogue } from '@/composants/dialogue';
import { ErreurService } from '@/services';
import { messageDe } from './crochets';

/** Appelé quand la connexion de l'organisateur n'est plus bonne. */
export const ContexteSession = createContext<{ sortir: () => void }>({ sortir: () => undefined });
export const useSession = () => use(ContexteSession);

/** Lance une action de l'organisateur : un seul toucher à la fois, et l'erreur s'affiche. */
export function useAction() {
  const demander = useDialogue();
  const { sortir } = useSession();
  const [occupe, setOccupe] = useState<string | null>(null);
  const lancer = useCallback(async (nom: string, action: () => Promise<unknown>): Promise<boolean> => {
    setOccupe(nom);
    try {
      await action();
      return true;
    } catch (e) {
      if (e instanceof ErreurService && e.code === 'session') sortir();
      else await demander({ titre: 'Action non faite', texte: messageDe(e), non: null });
      return false;
    } finally {
      setOccupe(null);
    }
  }, [demander, sortir]);
  return { occupe, lancer };
}
