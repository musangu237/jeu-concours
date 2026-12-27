import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { jourLisible, moisLisible, plusMois, semaines } from '@/domaine/dates';
import { Erreur, Texte } from './base';
import { Icone } from './icone';
import { couleurs } from './theme';

type Marque = { fond: string; mot: string } | null;

const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const Entete = () => <View style={styles.semaine}>{LETTRES.map((l, i) => <View key={i} style={styles.case}><Texte taille={14} couleur={couleurs.doux}>{l}</Texte></View>)}</View>;

function Case({ jour, choisi, marque, surJour }: { jour: string | null; choisi: boolean; marque: Marque; surJour: (j: string) => void }) {
  if (!jour) return <View style={styles.case} />;
  return (
    <Pressable
      accessibilityRole="checkbox" aria-checked={choisi} accessibilityLabel={`${jourLisible(jour)}${marque ? `, ${marque.mot}` : ''}`} onPress={() => surJour(jour)}
      style={[styles.case, styles.jour, marque && { backgroundColor: marque.fond }, choisi && { borderColor: couleurs.texte }]}>
      <Texte taille={16} poids={choisi ? 'gras' : 'normal'}>{Number(jour.slice(8))}</Texte>
    </Pressable>
  );
}

/** Montre seulement les jours donnés, mois par mois. */
export function JoursDuCours({ jours, choisis, surJour, marque }: { jours: string[]; choisis: string[]; surJour: (j: string) => void; marque: (j: string) => Marque }) {
  const ouverts = new Set(jours);
  const mois = [...new Set(jours.map((j) => j.slice(0, 7)))];
  return (
    <View style={{ gap: 4 }}>
      {mois.map((m) => (
        <View key={m} style={{ gap: 4 }}>
          <Texte poids="demi" centre style={{ paddingVertical: 6 }}>{moisLisible(m)}</Texte>
          <Entete />
          {semaines(m).map((s) => s.map((j) => (j && ouverts.has(j) ? j : null))).filter((s) => s.some(Boolean)).map((s, i) => (
            <View key={i} style={styles.semaine}>
              {s.map((j, k) => <Case key={k} jour={j} choisi={!!j && choisis.includes(j)} marque={j ? marque(j) : null} surJour={surJour} />)}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Une date à choisir dans un calendrier. */
export function ChampDate({ titre, valeur, surChoix, depart, erreur }: { titre: string; valeur: string; surChoix: (j: string) => void; depart: string; erreur?: string | null }) {
  const [ouvert, setOuvert] = useState(false);
  const [mois, setMois] = useState('');
  const vu = mois || (valeur || depart).slice(0, 7);
  return (
    <View style={{ gap: 6 }}>
      <Texte poids="demi">{titre}</Texte>
      <Pressable accessibilityRole="button" accessibilityLabel={titre} onPress={() => { setMois(''); setOuvert(!ouvert); }} style={[styles.champ, ouvert && { borderColor: couleurs.turquoise }]}>
        <Texte taille={18} couleur={valeur ? couleurs.texte : couleurs.doux} style={{ flex: 1 }}>{valeur ? jourLisible(valeur) : 'Choisir une date'}</Texte>
        <Icone nom="calendrier" couleur={couleurs.fonce} />
      </Pressable>
      {ouvert ? (
        <View style={{ gap: 4 }}>
          <View style={styles.tete}>
            <Pressable accessibilityRole="button" accessibilityLabel="Mois précédent" onPress={() => setMois(plusMois(vu, -1))} style={styles.fleche}><Icone nom="retour" /></Pressable>
            <Texte poids="demi">{moisLisible(vu)}</Texte>
            <Pressable accessibilityRole="button" accessibilityLabel="Mois suivant" onPress={() => setMois(plusMois(vu, 1))} style={styles.fleche}><Icone nom="suite" /></Pressable>
          </View>
          <Entete />
          {semaines(vu).map((s, i) => (
            <View key={i} style={styles.semaine}>
              {s.map((j, k) => <Case key={k} jour={j} choisi={j === valeur} marque={null} surJour={(x) => { surChoix(x); setOuvert(false); }} />)}
            </View>
          ))}
        </View>
      ) : null}
      <Erreur texte={erreur} />
    </View>
  );
}

const styles = StyleSheet.create({
  tete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fleche: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  semaine: { flexDirection: 'row', gap: 4 },
  case: { flex: 1, minHeight: 28, alignItems: 'center', justifyContent: 'center' },
  jour: { minHeight: 46, borderRadius: 12, borderWidth: 2.5, borderColor: 'transparent' },
  champ: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: couleurs.ligne, borderRadius: 14, paddingHorizontal: 14 },
});
