import AsyncStorage from '@react-native-async-storage/async-storage';

export const lire = (cle: string) => AsyncStorage.getItem(cle);
export const ecrire = (cle: string, valeur: string) => AsyncStorage.setItem(cle, valeur);
export const effacer = (cle: string) => AsyncStorage.removeItem(cle);

export async function lireObjet<T>(cle: string): Promise<T | null> {
  try {
    const t = await lire(cle);
    return t ? (JSON.parse(t) as T) : null;
  } catch {
    return null;
  }
}

export const ecrireObjet = (cle: string, valeur: unknown) => ecrire(cle, JSON.stringify(valeur));
