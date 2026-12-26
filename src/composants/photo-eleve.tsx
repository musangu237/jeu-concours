import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { initiales } from '@/domaine/texte';
import { cleLocale } from '@/etat/file-attente';
import { images } from '@/plateforme/images';
import { Texte } from './base';
import { couleurs } from './theme';

/** Adresse de la petite photo : celle du service, sinon celle gardée sur ce téléphone. */
export function useVignette(id: string, uri: string | null) {
  const [locale, setLocale] = useState<{ id: string; uri: string | null } | null>(null);
  useEffect(() => {
    if (uri) return;
    let actif = true;
    images.adresse(cleLocale(id, 'vignette')).then((a) => actif && setLocale({ id, uri: a }), () => undefined);
    return () => { actif = false; };
  }, [id, uri]);
  return uri ?? (locale?.id === id ? locale.uri : null);
}

type Props = { id: string; uri: string | null; prenom: string; nom: string; taille?: number };

export function PhotoEleve({ id, uri, prenom, nom, taille = 56 }: Props) {
  const adresse = useVignette(id, uri);
  const forme = { width: taille, height: taille, borderRadius: taille / 2, backgroundColor: couleurs.pale };
  if (adresse) return <Image source={{ uri: adresse }} style={forme} accessibilityLabel={`Photo de ${prenom}`} />;
  return (
    <View style={[forme, { alignItems: 'center', justifyContent: 'center' }]}>
      <Texte taille={taille * 0.36} poids="gras" couleur={couleurs.fonce} maxFontSizeMultiplier={1}>{initiales(prenom, nom)}</Texte>
    </View>
  );
}
