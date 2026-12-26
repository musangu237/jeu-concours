import { useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { messageDe } from '@/etat/crochets';
import { choisir, faireVignette, reduire, type Source } from '@/plateforme/photo';
import { Bouton, Erreur, Texte } from './base';
import { Icone } from './icone';
import { couleurs } from './theme';

export type TypePhoto = 'photo' | 'bulletin';

/** Réduit l'image. Pour l'élève, fait aussi la petite photo de la carte. */
export async function preparerPhoto(type: TypePhoto, uri: string): Promise<{ photo: string; vignette: string } | { bulletin: string }> {
  const image = await reduire(uri, type);
  return type === 'photo' ? { photo: image, vignette: await faireVignette(uri) } : { bulletin: image };
}

type Props = {
  type: TypePhoto;
  titre: string;
  aide: string;
  uri: string | null;
  erreur?: string;
  avantChoix: (type: TypePhoto) => Promise<void> | void;
  surPhoto: (p: Partial<Record<TypePhoto | 'vignette', string | null>>) => void;
};

export function ChampPhoto({ type, titre, aide, uri, erreur, avantChoix, surPhoto }: Props) {
  const [occupe, setOccupe] = useState(false);
  const [souci, setSouci] = useState<string | null>(null);

  const prendre = async (source: Source) => {
    setSouci(null);
    try {
      await avantChoix(type);
      const choisie = await choisir(source);
      if (!choisie) return;
      setOccupe(true);
      surPhoto(await preparerPhoto(type, choisie));
    } catch (e) {
      setSouci(messageDe(e));
    } finally {
      setOccupe(false);
    }
  };

  const largeur = type === 'photo' ? { width: 150, height: 180 } : { width: 180, height: 220 };
  return (
    <View style={{ gap: 10 }}>
      <Texte poids="demi">{titre}</Texte>
      {uri || occupe ? (
        <View style={styles.apercu}>
          {occupe ? (
            <View style={[styles.cadre, largeur]}><ActivityIndicator size="large" color={couleurs.fonce} /></View>
          ) : (
            <Image source={{ uri: uri! }} style={[styles.cadre, largeur]} resizeMode="cover" accessibilityLabel={`Aperçu : ${titre}`} />
          )}
          <Bouton titre="Reprendre" icone="photo" genre="clair" petit bloque={occupe} onPress={() => surPhoto(type === 'photo' ? { photo: null, vignette: null } : { bulletin: null })} />
        </View>
      ) : (
        <View style={[styles.vide, erreur ? { borderColor: couleurs.rouge } : null]}>
          <Icone nom={type === 'photo' ? 'eleve' : 'galerie'} taille={44} couleur={couleurs.fonce} />
          <Texte taille={15} couleur={couleurs.doux} centre>{aide}</Texte>
          <View style={styles.boutons}>
            <Bouton titre="Prendre une photo" icone="photo" petit style={{ flexGrow: 1 }} onPress={() => prendre('appareil')} />
            <Bouton titre="Galerie" icone="galerie" genre="clair" petit style={{ flexGrow: 1 }} onPress={() => prendre('galerie')} />
          </View>
        </View>
      )}
      <Erreur texte={souci ?? (uri ? null : erreur)} />
    </View>
  );
}

const styles = StyleSheet.create({
  vide: { borderWidth: 2, borderStyle: 'dashed', borderColor: couleurs.turquoise, borderRadius: 18, padding: 16, gap: 12, alignItems: 'center', backgroundColor: couleurs.pale },
  boutons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignSelf: 'stretch' },
  apercu: { flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
  cadre: { borderRadius: 16, backgroundColor: couleurs.gris, alignItems: 'center', justifyContent: 'center' },
});
