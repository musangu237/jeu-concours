import { StyleSheet, View } from 'react-native';
import { decouper } from '@/domaine/dates';
import { Texte } from './base';
import { couleurs } from './theme';

export function CompteARebours({ reste }: { reste: number }) {
  const d = decouper(reste);
  const cases = [['jours', d.jours], ['heures', d.heures], ['min', d.minutes], ['s', d.secondes]] as const;
  return (
    <View style={styles.ligne} accessibilityLabel={`${d.jours} jours, ${d.heures} heures, ${d.minutes} minutes`}>
      {cases.map(([nom, n]) => (
        <View key={nom} style={styles.case}>
          <Texte taille={28} poids="gras" maxFontSizeMultiplier={1.1}>{String(n).padStart(2, '0')}</Texte>
          <Texte taille={13} couleur={couleurs.doux} maxFontSizeMultiplier={1.1}>{nom}</Texte>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', gap: 8 },
  case: { flex: 1, alignItems: 'center', backgroundColor: couleurs.pale, borderRadius: 14, paddingVertical: 10 },
});
