import { useCallback } from 'react';
import { Linking } from 'react-native';
import { lienAppel, lienWhatsApp } from '@/domaine/telephone';
import { useDialogue } from './dialogue';

export function useLiens() {
  const demander = useDialogue();
  const ouvrir = useCallback(async (url: string, souci: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      await demander({ titre: souci, non: null });
    }
  }, [demander]);
  return {
    whatsapp: (texte: string, numero?: string) => ouvrir(lienWhatsApp(texte, numero), "WhatsApp ne s'ouvre pas sur ce téléphone."),
    appeler: (numero: string) => ouvrir(lienAppel(numero), "Ce téléphone ne peut pas appeler. Compose le numéro à la main."),
  };
}
