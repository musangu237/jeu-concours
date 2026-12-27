import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ASSIDUITES, PRESENCES, lireNote, type Presence, type Suivi } from '@/domaine/cours';
import { Bouton, Champ, Puces, Texte } from './base';
import { couleurs } from './theme';

const COULEURS_PRESENCE: Record<Presence, string> = { present: couleurs.vert, retard: couleurs.jaune, absent: couleurs.rose };

export const marquePresence = (s: Suivi | undefined) => (s ? { fond: COULEURS_PRESENCE[s.presence], mot: PRESENCES.find((p) => p.cle === s.presence)!.nom } : null);

export const LegendePresence = () => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
    {PRESENCES.map((p) => (
      <View key={p.cle} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 18, height: 18, borderRadius: 6, backgroundColor: COULEURS_PRESENCE[p.cle] }} />
        <Texte taille={14} couleur={couleurs.doux}>{p.nom}</Texte>
      </View>
    ))}
  </View>
);

/** Présent, Retard, Absent. `pour` complète le nom lu par les lecteurs d'écran. */
export function ChoixPresence({ valeur, surChoix, pour }: { valeur: Presence | null; surChoix: (p: Presence) => void; pour: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {PRESENCES.map((p) => {
        const actif = p.cle === valeur;
        return (
          <Pressable
            key={p.cle} accessibilityRole="radio" aria-checked={actif} accessibilityLabel={`${p.nom} : ${pour}`} onPress={() => surChoix(p.cle)}
            style={[styles.choix, actif && { backgroundColor: COULEURS_PRESENCE[p.cle], borderColor: COULEURS_PRESENCE[p.cle] }]}>
            <Texte taille={16} poids={actif ? 'gras' : 'normal'}>{p.nom}</Texte>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Tout est facultatif et se garde tout seul. */
export function DetailsSuivi({ suivi: s, changer, effacer }: { suivi: Suivi; changer: (x: Partial<Suivi>) => void; effacer: () => void }) {
  const [note, setNote] = useState(s.note === null ? '' : String(s.note).replace('.', ','));
  const [remarque, setRemarque] = useState(s.remarque);
  const lue = lireNote(note);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 6 }}>
        <Texte poids="demi">Assiduité</Texte>
        <Puces choix={ASSIDUITES} valeur={s.assiduite} surChoix={(assiduite) => changer({ assiduite: assiduite === s.assiduite ? null : assiduite })} />
      </View>
      <Champ
        titre="Note sur 20" value={note} keyboardType="decimal-pad" maxLength={5} erreur={lue === undefined ? 'La note va de 0 à 20.' : null}
        onChangeText={(t) => {
          setNote(t);
          const n = lireNote(t);
          if (n !== undefined) changer({ note: n });
        }}
      />
      <Champ titre="Remarque" value={remarque} maxLength={200} onChangeText={(t) => { setRemarque(t); changer({ remarque: t }); }} />
      <Bouton titre="Effacer ce jour" icone="poubelle" genre="lien" petit onPress={effacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  choix: { flex: 1, minHeight: 48, borderRadius: 14, borderWidth: 2, borderColor: couleurs.ligne, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
