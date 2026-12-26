import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Attente, Avis, Bouton, Ecran, Puces, Texte } from '@/composants/base';
import { useDialogue } from '@/composants/dialogue';
import { couleurs } from '@/composants/theme';
import { MODELE_QUESTIONS, decoderTexte, lireQuestions } from '@/domaine/csv';
import { NB_QUESTIONS } from '@/domaine/quiz';
import { pluriel } from '@/domaine/texte';
import { NIVEAUX, type Niveau } from '@/domaine/types';
import { useCharge } from '@/etat/crochets';
import { useAction } from '@/etat/organisateur';
import { choisirFichier, donnerCsv } from '@/plateforme/fichiers';
import { service } from '@/services';

export default function Questions() {
  const p = useLocalSearchParams<{ niveau?: Niveau }>();
  const [niveau, setNiveau] = useState<Niveau>(p.niveau ?? 'primaire');
  const { donnees, erreur, recharger } = useCharge(useCallback(() => service.questions(niveau).then((liste) => ({ niveau, liste })), [niveau]));
  const { occupe, lancer } = useAction();
  const demander = useDialogue();
  const liste = donnees?.niveau === niveau ? donnees.liste : null;

  const importer = () => lancer('import', async () => {
    const octets = await choisirFichier();
    if (!octets) return;
    const { questions, erreurs } = lireQuestions(decoderTexte(octets));
    const problemes = erreurs.length ? `\n\nLignes laissées de côté :\n${erreurs.slice(0, 6).join('\n')}${erreurs.length > 6 ? `\n... et ${erreurs.length - 6} autres.` : ''}` : '';
    if (!questions.length) return demander({ titre: 'Aucune question lue', texte: `Utilise le modèle.${problemes}`, non: null });
    if (!(await demander({ titre: `Ajouter ${pluriel(questions.length, 'question')} ?`, texte: `Les questions déjà présentes ne sont pas ajoutées deux fois.${problemes}`, oui: 'Ajouter' }))) return;
    const n = await service.importerQuestions(questions);
    recharger();
    await demander({ titre: 'Import fini', texte: `Questions ajoutées : ${n}.`, non: null });
  });

  const entete = (
    <View style={{ gap: 14, paddingBottom: 14 }}>
      <Puces choix={NIVEAUX} valeur={niveau} surChoix={setNiveau} />
      <Bouton titre="Ajouter une question" icone="plus" onPress={() => router.push({ pathname: '/organisateur/question', params: { niveau } })} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Bouton titre="Importer un CSV" icone="galerie" genre="clair" petit style={{ flexGrow: 1 }} occupe={occupe === 'import'} onPress={importer} />
        <Bouton titre="Modèle CSV" icone="enregistrer" genre="clair" petit style={{ flexGrow: 1 }} onPress={() => lancer('modele', () => donnerCsv('modele-questions.csv', MODELE_QUESTIONS))} />
      </View>
      {erreur ? <Avis genre="erreur">{erreur}</Avis> : null}
      {liste ? <Texte couleur={couleurs.doux}>{pluriel(liste.length, 'question')}{liste.length < NB_QUESTIONS ? `. Il en faut au moins ${NB_QUESTIONS}.` : ''}</Texte> : erreur ? null : <Attente />}
    </View>
  );
  return (
    <Ecran titre="Questions du quiz" defile={false}>
      <FlatList
        data={liste ?? []} keyExtractor={(q) => q.id} ListHeaderComponent={entete} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}
        renderItem={({ item: q }) => (
          <Pressable accessibilityRole="button" accessibilityLabel={q.texte} onPress={() => router.push({ pathname: '/organisateur/question', params: { niveau, id: q.id } })} style={styles.ligne}>
            <Texte poids="demi">{q.texte}</Texte>
            <Texte taille={15} couleur={couleurs.fonce}>{q.choix[q.bonne]}</Texte>
          </Pressable>
        )}
      />
    </Ecran>
  );
}

const styles = StyleSheet.create({ ligne: { borderBottomWidth: 1, borderColor: couleurs.ligne, paddingVertical: 12, gap: 2 } });
