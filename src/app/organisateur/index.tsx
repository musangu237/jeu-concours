import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Attente, Avis, Bouton, Ecran, Texte } from '@/composants/base';
import { useDialogue } from '@/composants/dialogue';
import { couleurs } from '@/composants/theme';
import { csvCandidats, csvResultats } from '@/domaine/csv';
import { NB_QUESTIONS } from '@/domaine/quiz';
import { NIVEAUX } from '@/domaine/types';
import { useCharge } from '@/etat/crochets';
import { useAction, useSession } from '@/etat/organisateur';
import { donnerCsv } from '@/plateforme/fichiers';
import { service } from '@/services';

const charger = () => service.tableauDeBord();

export default function TableauDeBord() {
  const { donnees: t, erreur } = useCharge(charger);
  const { occupe, lancer } = useAction();
  const { sortir } = useSession();
  const demander = useDialogue();
  const [sortie, setSortie] = useState(false);

  const exporter = (quoi: 'candidats' | 'resultats') => lancer(quoi, async () => {
    const lignes = await service.exporter();
    if (quoi === 'resultats' && !lignes.some((l) => l.resultat)) return demander({ titre: 'Aucun résultat', texte: "Personne n'a encore joué.", non: null });
    await donnerCsv(`${quoi}.csv`, quoi === 'candidats' ? csvCandidats(lignes) : csvResultats(lignes));
  });
  const quitter = async () => {
    setSortie(true);
    if (await lancer('sortie', () => service.deconnecter())) sortir();
    setSortie(false);
  };

  if (!t) return <Ecran titre="Tableau de bord">{erreur ? <Avis genre="erreur">{erreur}</Avis> : <Attente />}</Ecran>;
  const manque = NIVEAUX.filter((n) => t.questions[n.cle] < NB_QUESTIONS);
  const cases: [string, number, Href | null][] = [
    ['Inscrits', t.inscrits, '/organisateur/candidats'],
    ['À vérifier', t.aVerifier, { pathname: '/organisateur/candidats', params: { statut: 'en_attente' } }],
    ['Validés', t.valides, { pathname: '/organisateur/candidats', params: { statut: 'valide' } }],
    ['Places restantes', t.placesRestantes, null],
  ];
  return (
    <Ecran titre="Tableau de bord">
      <View style={styles.grille}>
        {cases.map(([nom, n, lien]) => (
          <Pressable key={nom} disabled={!lien} accessibilityRole={lien ? 'button' : undefined} accessibilityLabel={`${nom} : ${n}`} onPress={() => lien && router.push(lien)} style={[styles.case, nom === 'À vérifier' && n > 0 && { backgroundColor: '#FFF3CF' }]}>
            <Texte taille={34} poids="gras">{n.toLocaleString('fr-FR')}</Texte>
            <Texte taille={15} couleur={couleurs.doux}>{nom}</Texte>
          </Pressable>
        ))}
      </View>
      {manque.length ? <Avis genre="erreur">{`Il faut au moins ${NB_QUESTIONS} questions : ${manque.map((n) => `${n.nom} (${t.questions[n.cle]})`).join(', ')}.`}</Avis> : null}
      <View style={{ gap: 12 }}>
        <Bouton titre="Candidats" icone="groupe" onPress={() => router.push('/organisateur/candidats')} />
        <Bouton titre="Cours de remise à niveau" icone="calendrier" onPress={() => router.push('/organisateur/cours')} />
        <Bouton titre="Questions du quiz" icone="question" onPress={() => router.push('/organisateur/questions')} />
        <Bouton titre="Réglages" icone="reglages" onPress={() => router.push('/organisateur/reglages')} />
        <Bouton titre="Candidats pour Excel" icone="enregistrer" genre="clair" occupe={occupe === 'candidats'} onPress={() => exporter('candidats')} />
        <Bouton titre="Résultats pour Excel" icone="enregistrer" genre="clair" occupe={occupe === 'resultats'} onPress={() => exporter('resultats')} />
        <Bouton titre="Se déconnecter" icone="sortie" genre="lien" occupe={sortie} onPress={quitter} />
      </View>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  case: { flexGrow: 1, flexBasis: '45%', backgroundColor: couleurs.pale, borderRadius: 18, padding: 16 },
});
