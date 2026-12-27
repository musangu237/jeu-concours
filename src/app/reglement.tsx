import { Attente, Ecran, Texte } from '@/composants/base';
import { sommeLisible } from '@/domaine/texte';
import { useDonnees } from '@/etat/donnees';

export default function Reglement() {
  const { concours } = useDonnees();
  return (
    <Ecran titre="Règlement">
      {concours ? (
        <>
          <Texte>{concours.reglement}</Texte>
          <Texte taille={20} poids="gras">Lots</Texte>
          <Texte>{concours.lots}</Texte>
          <Texte poids="demi">Somme à gagner : {concours.prime ? sommeLisible(concours.prime) : 'elle sera bientôt annoncée.'}</Texte>
        </>
      ) : <Attente />}
    </Ecran>
  );
}
