import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Attente, Bouton, Carte, Ecran, Texte } from '@/composants/base';
import { Ligne, Section } from '@/composants/listes';
import { couleurs } from '@/composants/theme';
import { elevesDe, joursNotes, joursOuverts, resumer } from '@/domaine/cours';
import { jourLisible } from '@/domaine/dates';
import { phrasePeriode, phraseResume } from '@/domaine/phrases';
import { pluriel } from '@/domaine/texte';
import { aujourdhui, useCours } from '@/etat/enseignant';

export default function Classe() {
  const { classe } = useLocalSearchParams<{ classe: string }>();
  const { pret, cours } = useCours();
  if (!pret) return <Ecran titre={classe}><Attente /></Ecran>;
  const periode = cours.periodes[classe];
  if (!periode) return <Redirect href="/" />;
  const eleves = elevesDe(cours, classe);
  const ouvert = joursOuverts(periode, aujourdhui()).length > 0;
  const jours = joursNotes(cours, classe).length;
  return (
    <Ecran titre={classe} pied={eleves.length && ouvert ? <Bouton titre="Faire l'appel" icone="calendrier" onPress={() => router.push({ pathname: '/classe/[classe]/appel', params: { classe } })} /> : null}>
      <Carte style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Texte poids="demi" style={{ flex: 1 }}>{phrasePeriode(periode)}</Texte>
        <Bouton titre="Modifier" genre="lien" petit onPress={() => router.push({ pathname: '/dates', params: { classe } })} />
      </Carte>
      {ouvert ? null : <Texte couleur={couleurs.doux}>Les cours commencent le {jourLisible(periode.debut).toLowerCase()}.</Texte>}
      <Section>{pluriel(eleves.length, 'élève')}</Section>
      <Bouton titre="Ajouter des élèves" icone="plus" genre={eleves.length ? 'clair' : 'plein'} onPress={() => router.push({ pathname: '/classe/[classe]/ajouter', params: { classe } })} />
      {eleves.map((e) => <Ligne key={e.id} titre={e.nom} detail={phraseResume(resumer(cours, e, jours))} surToucher={() => router.push({ pathname: '/eleve/[id]', params: { id: e.id } })} />)}
    </Ecran>
  );
}
