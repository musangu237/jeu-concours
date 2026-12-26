import type { ComponentRef, Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { afficherCode } from '@/domaine/texte';
import type { EleveVue } from '@/domaine/types';
import { Texte } from './base';
import { PhotoEleve } from './photo-eleve';
import { couleurs } from './theme';

export function CarteCandidat({ eleve: e, concours, ref }: { eleve: EleveVue; concours: string; ref?: Ref<ComponentRef<typeof View>> }) {
  return (
    <View ref={ref} collapsable={false} style={styles.carte}>
      <View style={styles.haut}>
        <Texte taille={19} poids="gras" centre>{concours}</Texte>
        <Texte taille={14} centre>Carte de candidat</Texte>
      </View>
      <View style={styles.corps}>
        <PhotoEleve id={e.id} uri={e.vignette} prenom={e.prenom} nom={e.nom} taille={132} />
        <Texte taille={28} poids="gras" centre>{e.prenom}</Texte>
        <Texte taille={15} couleur={couleurs.doux} centre>{e.classe} · {e.etablissement}</Texte>
        <View style={styles.code}>
          <Texte taille={14} couleur={couleurs.doux}>Code</Texte>
          <Texte taille={38} poids="gras" maxFontSizeMultiplier={1.1} selectable>{afficherCode(e.code)}</Texte>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { borderRadius: 24, borderWidth: 2, borderColor: couleurs.turquoise, overflow: 'hidden', backgroundColor: couleurs.fond, width: '100%', maxWidth: 380, alignSelf: 'center' },
  haut: { backgroundColor: couleurs.turquoise, padding: 14 },
  corps: { alignItems: 'center', padding: 20, gap: 8 },
  code: { alignItems: 'center', backgroundColor: couleurs.pale, borderRadius: 18, paddingVertical: 10, alignSelf: 'stretch', marginTop: 8 },
});
