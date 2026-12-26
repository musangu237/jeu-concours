import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { Platform, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import type { ComponentRef, RefObject } from 'react';
import type { InfosCarte } from './carte-type';

/** Photographie la carte affichée et la range dans la galerie. */
export async function enregistrerCarte(vue: RefObject<ComponentRef<typeof View> | null>, _infos: InfosCarte): Promise<string> {
  // Depuis Android 10, ajouter une image ne demande aucune autorisation.
  if (Platform.OS !== 'android' || Number(Platform.Version) < 29) {
    const p = await requestPermissionsAsync(true);
    if (!p.granted) throw new Error("Autorise l'accès aux photos pour enregistrer la carte.");
  }
  const uri = await captureRef(vue, { format: 'png', result: 'tmpfile' });
  await Asset.create(uri.startsWith('file://') ? uri : `file://${uri}`);
  return 'La carte est dans ta galerie.';
}
