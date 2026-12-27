import { Redirect, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Attente, Avis, Bouton, Carte, Ecran, Texte, Titre } from '@/composants/base';
import { useLiens } from '@/composants/liens';
import { Chiffres, Section } from '@/composants/listes';
import { LegendePresence, marquePresence } from '@/composants/suivi';
import { couleurs } from '@/composants/theme';
import { ASSIDUITES, nomAssiduite, resumer, suivisDe } from '@/domaine/cours';
import { jourLisible } from '@/domaine/dates';
import { texteNote } from '@/domaine/phrases';
import { afficherTelephone } from '@/domaine/telephone';
import { useAction, useDonnees } from '@/etat/admin';
import { service } from '@/services/admin';

export default function PageEleve() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { donnees: d, erreur, recharger } = useDonnees();
  const { occupe, lancer } = useAction();
  const { appeler } = useLiens();
  if (!d) return <Ecran titre="Élève">{erreur ? <Avis genre="erreur">{erreur}</Avis> : <Attente />}</Ecran>;
  const e = d.cours.eleves.find((x) => x.id === id);
  if (!e) return <Redirect href="/" />;
  const r = resumer(d.cours, e);
  const retenu = d.retenus.includes(id);
  const jours = Object.entries(suivisDe(d.cours, e)).sort(([a], [b]) => b.localeCompare(a));
  const basculer = async () => {
    if (await lancer('retenir', () => service.retenir(id, !retenu))) recharger();
  };
  return (
    <Ecran titre="Élève" pied={<Bouton titre={retenu ? 'Retirer de la formation' : 'Retenir pour la formation'} icone="medaille" genre={retenu ? 'clair' : 'plein'} occupe={occupe === 'retenir'} onPress={basculer} />}>
      <View style={{ gap: 4 }}>
        <Titre>{e.nom}</Titre>
        <Texte couleur={couleurs.doux}>{[e.classe, e.sexe === 'F' ? 'Fille' : e.sexe === 'G' ? 'Garçon' : '', e.etablissement].filter(Boolean).join(' · ')}</Texte>
        {retenu ? <Texte poids="demi" couleur={couleurs.fonce}>Retenu pour la formation en IA</Texte> : null}
      </View>
      <Chiffres valeurs={[
        ['Présence', r.taux === null ? '–' : `${r.taux} %`], ['Note', texteNote(r.moyenne)], ['Assiduité', nomAssiduite(r.assiduite) ?? '–'],
        ['Retards', r.retards], ['Absences', r.absents], ['Non notés', r.nonNotes],
      ]} />
      {e.tuteur ? <Bouton titre={`Appeler le tuteur ${afficherTelephone(e.tuteur)}`} icone="appel" genre="clair" petit onPress={() => appeler(e.tuteur)} /> : null}
      <Section>Jour par jour</Section>
      <LegendePresence />
      {jours.length ? null : <Texte couleur={couleurs.doux}>Aucune présence notée.</Texte>}
      {jours.map(([jour, s]) => (
        <Carte key={jour} style={{ gap: 4, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 14, alignSelf: 'stretch', borderRadius: 7, marginRight: 8, backgroundColor: marquePresence(s)!.fond }} />
          <View style={{ flex: 1, gap: 2 }}>
            <Texte poids="demi">{jourLisible(jour)}</Texte>
            <Texte taille={15} couleur={couleurs.doux}>{[marquePresence(s)!.mot, ASSIDUITES.find((a) => a.cle === s.assiduite)?.nom ?? '', s.note === null ? '' : `Note ${texteNote(s.note)}`].filter(Boolean).join(' · ')}</Texte>
            {s.remarque ? <Texte taille={15}>{s.remarque}</Texte> : null}
            <Texte taille={14} couleur={couleurs.doux}>{s.par}</Texte>
          </View>
        </Carte>
      ))}
    </Ecran>
  );
}
