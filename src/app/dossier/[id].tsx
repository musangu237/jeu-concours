import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { Attente, Avis, Bouton, Carte, Ecran, Statut, Texte, Titre } from '@/composants/base';
import { CompteARebours } from '@/composants/compte-a-rebours';
import { PhotoEleve } from '@/composants/photo-eleve';
import { couleurs } from '@/composants/theme';
import { dureeLisible } from '@/domaine/dates';
import { etatQuiz } from '@/domaine/quiz';
import type { Concours, EleveVue } from '@/domaine/types';
import { useMaintenant } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';

export default function Dossier() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pret, concours, eleves, actualiser } = useDonnees();
  useFocusEffect(useCallback(() => void actualiser(), [actualiser]));
  const e = eleves.find((x) => x.id === id);
  if (!e) return pret ? <Redirect href="/" /> : <Ecran titre="Dossier"><Attente /></Ecran>;
  return (
    <Ecran titre="Dossier">
      <View style={{ alignItems: 'center', gap: 8 }}>
        <PhotoEleve id={e.id} uri={e.vignette} prenom={e.prenom} nom={e.nom} taille={120} />
        <Titre centre>{e.prenom}</Titre>
        <Texte couleur={couleurs.doux} centre>{e.classe} · {e.etablissement}</Texte>
        <View style={{ alignSelf: 'center' }}><Statut statut={e.statut} /></View>
      </View>
      <Explication eleve={e} />
      {e.statut === 'valide' && concours ? <Quiz eleve={e} concours={concours} /> : null}
      <Bouton titre="Voir la carte" icone="medaille" genre="clair" onPress={() => router.push({ pathname: '/carte/[id]', params: { id } })} />
    </Ecran>
  );
}

function Explication({ eleve: e }: { eleve: EleveVue }) {
  if (e.statut === 'en_attente') return <Avis>{"Le dossier est bien arrivé. L'organisateur va le vérifier."}</Avis>;
  if (e.statut === 'refuse') return <Avis genre="erreur">{`Le dossier est refusé.${e.motif ? ` ${e.motif}` : ''}`}</Avis>;
  if (e.statut === 'a_corriger')
    return (
      <>
        <Avis genre="erreur">{e.motif}</Avis>
        <Bouton titre="Corriger" icone="corriger" onPress={() => router.push({ pathname: '/correction/[id]', params: { id: e.id } })} />
      </>
    );
  return null;
}

function Quiz({ eleve: e, concours }: { eleve: EleveVue; concours: Concours }) {
  const { decalage } = useDonnees();
  const maintenant = useMaintenant(decalage);
  const etat = etatQuiz(concours, maintenant);
  if (e.resultat)
    return (
      <Carte style={{ alignItems: 'center', backgroundColor: couleurs.pale, borderColor: couleurs.turquoise }}>
        <Texte poids="demi">Résultat du quiz</Texte>
        <Texte taille={44} poids="gras">{e.resultat.score} / {e.resultat.total}</Texte>
        <Texte taille={20} poids="demi">Rang : {e.resultat.rang} sur {e.resultat.candidats}</Texte>
        <Texte couleur={couleurs.doux}>Temps : {dureeLisible(e.resultat.dureeMs)}</Texte>
        <Bouton titre="Voir les résultats" genre="clair" petit onPress={() => router.push('/resultats')} />
      </Carte>
    );
  const jouer = () => router.push({ pathname: '/quiz/[id]', params: { id: e.id } });
  return (
    <Carte>
      <Texte taille={20} poids="gras">Quiz</Texte>
      {e.quiz === 'termine' ? <Texte>{"Le quiz est terminé. Le score et le rang apparaîtront ici quand l'organisateur publiera les résultats."}</Texte>
        : e.quiz === 'en_cours' ? <><Texte>Le quiz est commencé. Le temps continue !</Texte><Bouton titre="Reprendre le quiz" icone="jouer" onPress={jouer} /></>
          : etat === 'ouvert' ? <><Texte>20 questions, 10 minutes, un seul essai.</Texte><Bouton titre="Jouer au quiz" icone="jouer" onPress={jouer} /></>
            : etat === 'avant' ? <><Texte>Le quiz ouvre dans :</Texte><CompteARebours reste={Date.parse(concours.quizDebut!) - maintenant} /></>
              : <Texte>{etat === 'fini' ? 'Le quiz est fermé.' : 'La date du quiz sera bientôt annoncée.'}</Texte>}
    </Carte>
  );
}
