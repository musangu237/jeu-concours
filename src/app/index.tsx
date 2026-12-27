import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { Attente, Avis, Bouton, Ecran, Texte, Titre } from '@/composants/base';
import { LigneAttente, LigneEleve } from '@/composants/ligne-eleve';
import { Logo } from '@/composants/logo';
import { couleurs } from '@/composants/theme';
import { dateLisible } from '@/domaine/dates';
import { useMaintenant } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { service } from '@/services';

export default function Accueil() {
  const { pret, concours, decalage, eleves, attente, enLigne, actualiser } = useDonnees();
  const maintenant = useMaintenant(decalage);
  useFocusEffect(useCallback(() => void actualiser(), [actualiser]));
  const vide = !eleves.length && !attente.length;
  return (
    <Ecran>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 12 }}>
        <Logo />
        <Titre taille={27} centre>{concours?.nom ?? 'Jeu Concours'}</Titre>
        {concours?.quizDebut ? <Texte taille={16} couleur={couleurs.doux} centre>Quiz : {dateLisible(concours.quizDebut)}</Texte> : null}
      </View>
      {service.mode === 'demo' ? <Avis>Démonstration : les données et les dates sont des EXEMPLES.</Avis> : null}
      {enLigne ? null : <Avis>Pas de réseau. Tu peux continuer : les dossiers partiront tout seuls.</Avis>}

      <View style={{ gap: 12 }}>
        <Bouton titre="Je m'inscris" icone="eleve" onPress={() => router.push('/inscription')} />
        <Bouton titre="J'inscris mes élèves" icone="groupe" onPress={() => router.push('/enseignant')} />
        <Bouton titre="Cours de remise à niveau" icone="calendrier" onPress={() => router.push('/cours')} />
        <Bouton titre="J'ai déjà un code" icone="code" genre="clair" onPress={() => router.push('/code')} />
        {concours?.resultatsPublies ? <Bouton titre="Voir les résultats" icone="medaille" genre="clair" onPress={() => router.push('/resultats')} /> : null}
      </View>

      <View style={{ gap: 12 }}>
        <Texte taille={20} poids="gras" accessibilityRole="header">Élèves sur ce téléphone</Texte>
        {!pret && vide ? <Attente /> : null}
        {pret && vide ? <Texte couleur={couleurs.doux}>Aucun élève pour le moment.</Texte> : null}
        {attente.map((d) => <LigneAttente key={d.id} dossier={d} />)}
        {eleves.map((e) => <LigneEleve key={e.id} eleve={e} concours={concours} maintenant={maintenant} />)}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 4 }}>
        <Bouton titre="Règlement" genre="lien" petit onPress={() => router.push('/reglement')} />
        <Bouton titre="Confidentialité" genre="lien" petit onPress={() => router.push('/confidentialite')} />
        <Bouton titre="Organisateur" genre="lien" petit onPress={() => router.push('/organisateur')} />
      </View>
    </Ecran>
  );
}
