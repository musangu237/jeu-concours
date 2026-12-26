import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Attente, Bouton, Champ, Ecran, Erreur, Puces, Saisie, Texte, reculer } from '@/composants/base';
import { useDialogue } from '@/composants/dialogue';
import { Icone } from '@/composants/icone';
import { couleurs } from '@/composants/theme';
import { verifierQuestion } from '@/domaine/csv';
import { propre } from '@/domaine/texte';
import { NIVEAUX, type Niveau, type Question } from '@/domaine/types';
import { useCharge } from '@/etat/crochets';
import { useAction } from '@/etat/organisateur';
import { service } from '@/services';

export default function PageQuestion() {
  const { id, niveau } = useLocalSearchParams<{ id?: string; niveau: Niveau }>();
  const { donnees } = useCharge(useCallback(async () => ({ q: id ? (await service.questions(niveau)).find((x) => x.id === id) : undefined }), [id, niveau]));
  if (!donnees) return <Ecran titre="Question"><Attente /></Ecran>;
  return <Edition depart={donnees.q ?? { niveau, texte: '', choix: ['', '', '', ''], bonne: -1 }} />;
}

function Edition({ depart }: { depart: Omit<Question, 'id'> & { id?: string } }) {
  const [q, setQ] = useState(depart);
  const [souci, setSouci] = useState<string | null>(null);
  const { occupe, lancer } = useAction();
  const demander = useDialogue();

  const garder = async () => {
    const nette = { ...q, texte: propre(q.texte), choix: q.choix.map(propre) as Question['choix'] };
    const probleme = nette.bonne < 0 ? 'touche la bonne réponse' : verifierQuestion(nette);
    if (probleme) return setSouci(`À corriger : ${probleme}.`);
    if (await lancer('garder', () => service.enregistrerQuestion(nette))) reculer();
  };
  const supprimer = async () => {
    if (!(await demander({ titre: 'Supprimer cette question ?', oui: 'Supprimer', danger: true }))) return;
    if (await lancer('supprimer', () => service.supprimerQuestion(q.id!))) reculer();
  };

  return (
    <Ecran titre={q.id ? 'Modifier la question' : 'Nouvelle question'}>
      <Puces choix={NIVEAUX} valeur={q.niveau} surChoix={(niveau) => setQ({ ...q, niveau })} />
      <Champ titre="Question" value={q.texte} onChangeText={(texte) => setQ({ ...q, texte })} multiline maxLength={400} />
      <Texte poids="demi">4 choix : touche le rond de la bonne réponse</Texte>
      {q.choix.map((c, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Pressable accessibilityRole="radio" accessibilityLabel={`Bonne réponse : choix ${i + 1}`} aria-checked={q.bonne === i} onPress={() => setQ({ ...q, bonne: i })} style={[styles.rond, q.bonne === i && { backgroundColor: couleurs.turquoise, borderColor: couleurs.turquoise }]}>
            {q.bonne === i ? <Icone nom="ok" /> : null}
          </Pressable>
          <Saisie accessibilityLabel={`Choix ${i + 1}`} placeholder={`Choix ${i + 1}`} value={c} onChangeText={(t) => setQ({ ...q, choix: q.choix.map((x, k) => (k === i ? t : x)) as Question['choix'] })} maxLength={150} style={{ flex: 1, minWidth: 0 }} />
        </View>
      ))}
      <Erreur texte={souci} />
      <Bouton titre="Enregistrer" icone="ok" occupe={occupe === 'garder'} onPress={garder} />
      {q.id ? <Bouton titre="Supprimer" icone="poubelle" genre="danger" occupe={occupe === 'supprimer'} onPress={supprimer} /> : null}
    </Ecran>
  );
}

const styles = StyleSheet.create({ rond: { width: 48, height: 48, borderRadius: 24, borderWidth: 2.5, borderColor: couleurs.ligne, alignItems: 'center', justifyContent: 'center' } });
