import { StyleSheet, View } from 'react-native';
import type { Numero } from '@/domaine/formulaire';
import { Bouton, Erreur, Saisie, Texte } from './base';

type Props = { titre: string; valeur: Numero; surChange: (n: Numero) => void; erreur?: string; meme?: () => void };

export function ChampNumero({ titre, valeur, surChange, erreur, meme }: Props) {
  return (
    <View style={{ gap: 6 }}>
      <Texte poids="demi">{titre}</Texte>
      <View style={styles.ligne}>
        <Saisie accessibilityLabel={`Indicatif, ${titre}`} value={valeur.indicatif} onChangeText={(indicatif) => surChange({ ...valeur, indicatif })} keyboardType="phone-pad" maxLength={5} style={styles.indicatif} />
        <Saisie accessibilityLabel={titre} value={valeur.numero} onChangeText={(numero) => surChange({ ...valeur, numero })} keyboardType="phone-pad" maxLength={20} erreur={!!erreur} style={{ flex: 1, minWidth: 0 }} placeholder="6 XX XX XX XX" />
      </View>
      {meme ? <Bouton titre="Même numéro" genre="clair" petit onPress={meme} style={{ alignSelf: 'flex-start' }} /> : null}
      <Erreur texte={erreur} />
    </View>
  );
}

const styles = StyleSheet.create({ ligne: { flexDirection: 'row', gap: 10 }, indicatif: { width: 86, textAlign: 'center', paddingHorizontal: 4 } });
