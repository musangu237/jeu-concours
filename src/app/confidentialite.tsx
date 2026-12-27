import { View } from 'react-native';
import { Bouton, Ecran, Texte } from '@/composants/base';
import { useLiens } from '@/composants/liens';
import { messageEffacement } from '@/domaine/messages';
import { useDonnees } from '@/etat/donnees';

const POINTS: [string, string][] = [
  ['À quoi servent les données ?', 'Les élèves sont mineurs. Leurs données servent seulement à ce concours et à ses cours. Le tuteur doit être d’accord.'],
  ['Qui les voit ?', "Après l'envoi, seul l'organisateur voit le bulletin et les numéros. Le classement montre le prénom, l'initiale du nom et l'établissement."],
  ['Les cours de remise à niveau', "Les enseignants qui ont le code voient la liste des élèves, leurs présences, leurs notes et le numéro du tuteur. L'organisateur aussi. Ces données servent à suivre les cours et à choisir les gagnants."],
  ['Sur ce téléphone', "Après l'envoi, le bulletin et la grande photo sont effacés du téléphone. Il reste la petite photo de la carte."],
  ['Combien de temps ?', 'Tout est effacé 3 mois après les résultats.'],
  ['Tu veux effacer plus tôt ?', "Écris à l'organisateur sur WhatsApp, avec le code de la carte."],
];

export default function Confidentialite() {
  const { concours } = useDonnees();
  const { whatsapp } = useLiens();
  const numero = concours?.organisateurWhatsapp;
  return (
    <Ecran titre="Confidentialité">
      {POINTS.map(([titre, texte]) => (
        <View key={titre} style={{ gap: 4 }}>
          <Texte taille={19} poids="gras">{titre}</Texte>
          <Texte>{texte}</Texte>
        </View>
      ))}
      {concours ? <Texte poids="demi">Organisateur : {concours.organisateurNom}</Texte> : null}
      {numero ? <Bouton titre="Demander l'effacement" icone="whatsapp" onPress={() => whatsapp(messageEffacement(concours.nom), numero)} />
        : <Texte>EXEMPLE : le numéro WhatsApp de l’organisateur sera affiché ici.</Texte>}
    </Ecran>
  );
}
