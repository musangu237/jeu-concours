import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { poids } from './images';

export type Source = 'appareil' | 'galerie';

const LIMITES = {
  photo: { cote: 800, octets: 150 * 1024 },
  bulletin: { cote: 1600, octets: 500 * 1024 },
};
const COTE_VIGNETTE = 240;

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false };

/** Ouvre l'appareil photo ou la galerie. Rend null si la personne annule. */
export async function choisir(source: Source): Promise<string | null> {
  if (source === 'appareil' && !(await ImagePicker.requestCameraPermissionsAsync()).granted)
    throw new Error("Autorise l'appareil photo dans les réglages du téléphone, ou choisis dans la galerie.");
  const r = source === 'appareil' ? await ImagePicker.launchCameraAsync(OPTIONS) : await ImagePicker.launchImageLibraryAsync(OPTIONS);
  return r.canceled ? null : r.assets[0].uri;
}

/** Sur un petit téléphone, Android ferme parfois l'application pendant la photo. On récupère alors la photo ici. */
export async function photoOubliee(): Promise<string | null> {
  if (Platform.OS !== 'android') return null;
  const r = await ImagePicker.getPendingResultAsync();
  return r && 'assets' in r && r.assets ? r.assets[0].uri : null;
}

async function enJpeg(uri: string, cote: number, compress: number) {
  // L'image est réduite dès la lecture : un téléphone avec peu de mémoire ne se bloque pas.
  const rendu = await ImageManipulator.manipulate(uri, { maxWidth: cote, maxHeight: cote }).renderAsync();
  return rendu.saveAsync({ format: SaveFormat.JPEG, compress });
}

/** Baisse la qualité, puis la taille, jusqu'à passer sous la limite. */
export async function reduire(uri: string, type: keyof typeof LIMITES): Promise<string> {
  const { cote, octets } = LIMITES[type];
  for (const echelle of [1, 0.85, 0.7, 0.55])
    for (const qualite of [0.85, 0.7, 0.55, 0.4]) {
      const r = await enJpeg(uri, Math.round(cote * echelle), qualite);
      if ((await poids(r.uri)) <= octets) return r.uri;
    }
  throw new Error('Cette image est trop lourde. Prends une autre photo.');
}

/** Petite photo carrée. Le visage est souvent en haut : on coupe un peu plus le bas. */
export async function faireVignette(uri: string): Promise<string> {
  const r = await enJpeg(uri, 480, 0.9);
  const cote = Math.min(r.width, r.height);
  const carre = { originX: Math.floor((r.width - cote) / 2), originY: Math.floor((r.height - cote) / 3), width: cote, height: cote };
  const rendu = await ImageManipulator.manipulate(r.uri).crop(carre).resize({ width: COTE_VIGNETTE, height: COTE_VIGNETTE }).renderAsync();
  return (await rendu.saveAsync({ format: SaveFormat.JPEG, compress: 0.75 })).uri;
}
