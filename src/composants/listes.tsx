import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Texte } from './base';
import { Icone } from './icone';
import { couleurs } from './theme';

/** Une ligne à toucher : un titre, un détail, une flèche. */
export function Ligne({ titre, detail, surToucher, avant }: { titre: string; detail?: string; surToucher: () => void; avant?: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={titre} onPress={surToucher} style={styles.ligne}>
      {avant}
      <View style={{ flex: 1, gap: 2 }}>
        <Texte taille={18} poids="demi">{titre}</Texte>
        {detail ? <Texte taille={15} couleur={couleurs.doux}>{detail}</Texte> : null}
      </View>
      <Icone nom="suite" couleur={couleurs.doux} />
    </Pressable>
  );
}

export const Section = ({ children }: { children: ReactNode }) => <Texte taille={20} poids="gras" accessibilityRole="header">{children}</Texte>;

/** Des chiffres côte à côte. */
export function Chiffres({ valeurs }: { valeurs: [nom: string, valeur: string | number][] }) {
  return (
    <View style={styles.chiffres}>
      {valeurs.map(([nom, v]) => (
        <View key={nom} style={styles.chiffre}>
          <Texte taille={22} poids="gras">{v}</Texte>
          <Texte taille={14} couleur={couleurs.doux}>{nom}</Texte>
        </View>
      ))}
    </View>
  );
}

/** Seulement dans la version de test. */
export const MentionTest = () => (process.env.EXPO_PUBLIC_DATA_MODE === 'demo'
  ? <Texte taille={14} couleur={couleurs.doux} centre>{"Version de test. Les données restent sur ce téléphone."}</Texte> : null);

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: couleurs.ligne, borderRadius: 18, padding: 14, minHeight: 64 },
  chiffres: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chiffre: { flexGrow: 1, flexBasis: '28%', backgroundColor: couleurs.gris, borderRadius: 14, padding: 12 },
});
