import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Attente, Avis, Ecran, Puces, Texte } from '@/composants/base';
import { couleurs } from '@/composants/theme';
import { dureeLisible } from '@/domaine/dates';
import { NIVEAUX, type Niveau } from '@/domaine/types';
import { useCharge } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { service } from '@/services';

export default function Resultats() {
  const { concours } = useDonnees();
  const [niveau, setNiveau] = useState<Niveau>('primaire');
  const { donnees, erreur } = useCharge(useCallback(() => service.classement(niveau).then((lignes) => ({ niveau, lignes })), [niveau]));
  const lignes = donnees?.niveau === niveau ? donnees.lignes : null;
  return (
    <Ecran titre="Résultats">
      <Puces choix={NIVEAUX} valeur={niveau} surChoix={setNiveau} />
      {erreur ? <Avis genre="erreur">{erreur}</Avis> : null}
      {!lignes && !erreur ? <Attente /> : null}
      {lignes && !lignes.length ? <Avis>{concours?.resultatsPublies ? 'Aucun résultat pour ce niveau.' : 'Les résultats ne sont pas encore publiés.'}</Avis> : null}
      {lignes?.map((l, i) => (
        <View key={i} style={styles.ligne}>
          <View style={[styles.rang, l.rang <= 3 && { backgroundColor: couleurs.jaune }]}><Texte taille={18} poids="gras">{l.rang}</Texte></View>
          <View style={{ flex: 1 }}>
            <Texte poids="demi">{l.prenom} {l.initiale}.</Texte>
            <Texte taille={14} couleur={couleurs.doux}>{l.etablissement}</Texte>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Texte poids="gras">{l.score}/{l.total}</Texte>
            <Texte taille={14} couleur={couleurs.doux}>{dureeLisible(l.dureeMs)}</Texte>
          </View>
        </View>
      ))}
    </Ecran>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderColor: couleurs.ligne, paddingBottom: 12 },
  rang: { minWidth: 44, height: 44, paddingHorizontal: 6, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.gris },
});
