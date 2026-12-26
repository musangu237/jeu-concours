import { Attente, Ecran, Texte } from '@/composants/base';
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
        </>
      ) : <Attente />}
    </Ecran>
  );
}
