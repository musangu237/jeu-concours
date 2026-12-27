import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { jourLisible, moisLisible, plusMois, semaines } from '@/domaine/dates';
import { Texte } from './base';
import { Icone } from './icone';
import { couleurs } from './theme';

type Props = {
  aujourdhui: string;
  choisis: string[];
  surJour: (jour: string) => void;
  /** Couleur et mot d'un jour déjà noté. */
  marque?: (jour: string) => { fond: string; mot: string } | null;
};

const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Un mois à la fois. Les jours à venir sont bloqués. */
export function Calendrier({ aujourdhui, choisis, surJour, marque }: Props) {
  const [mois, setMois] = useState((choisis[0] ?? aujourdhui).slice(0, 7));
  const fin = mois >= aujourdhui.slice(0, 7);
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.tete}>
        <Pressable accessibilityRole="button" accessibilityLabel="Mois d'avant" onPress={() => setMois(plusMois(mois, -1))} style={styles.fleche}><Icone nom="retour" /></Pressable>
        <Texte poids="demi">{moisLisible(mois)}</Texte>
        <Pressable accessibilityRole="button" accessibilityLabel="Mois d'après" disabled={fin} onPress={() => setMois(plusMois(mois, 1))} style={[styles.fleche, fin && { opacity: 0.25 }]}><Icone nom="suite" /></Pressable>
      </View>
      <View style={styles.semaine}>{LETTRES.map((l, i) => <View key={i} style={styles.case}><Texte taille={14} couleur={couleurs.doux}>{l}</Texte></View>)}</View>
      {semaines(mois).map((s, i) => (
        <View key={i} style={styles.semaine}>
          {s.map((jour, k) => {
            if (!jour) return <View key={k} style={styles.case} />;
            const m = marque?.(jour);
            const choisi = choisis.includes(jour);
            return (
              <Pressable
                key={k} accessibilityRole="checkbox" aria-checked={choisi} accessibilityLabel={`${jourLisible(jour)}${m ? `, ${m.mot}` : ''}`}
                disabled={jour > aujourdhui} onPress={() => surJour(jour)}
                style={[styles.case, styles.jour, m && { backgroundColor: m.fond }, choisi && { borderColor: couleurs.texte }, jour > aujourdhui && { opacity: 0.3 }]}>
                <Texte taille={16} poids={choisi || jour === aujourdhui ? 'gras' : 'normal'}>{Number(jour.slice(8))}</Texte>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fleche: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  semaine: { flexDirection: 'row', gap: 4 },
  case: { flex: 1, minHeight: 28, alignItems: 'center', justifyContent: 'center' },
  jour: { minHeight: 46, borderRadius: 12, borderWidth: 2.5, borderColor: 'transparent' },
});
