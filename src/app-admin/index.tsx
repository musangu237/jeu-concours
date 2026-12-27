import { router } from 'expo-router';
import { View } from 'react-native';
import { Attente, Avis, Bouton, Ecran, Titre } from '@/composants/base';
import { Ligne, MentionTest, Section } from '@/composants/listes';
import { Logo } from '@/composants/logo';
import { PLACES_FORMATION, classesDe, elevesDe, joursNotes } from '@/domaine/cours';
import { csvEleves, csvJours } from '@/domaine/csv';
import { phrasePeriode } from '@/domaine/phrases';
import { pluriel } from '@/domaine/texte';
import { useAction, useDonnees } from '@/etat/admin';
import { donnerCsv } from '@/plateforme/fichiers';

export default function Accueil() {
  const { donnees: d, erreur } = useDonnees();
  const { occupe, lancer } = useAction();
  if (!d) return <Ecran>{erreur ? <Avis genre="erreur">{erreur}</Avis> : <Attente />}</Ecran>;
  const { cours, retenus, premier } = d;
  return (
    <Ecran>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 8 }}>
        <Logo taille={60} />
        <Titre style={{ flex: 1 }}>Remise à niveau</Titre>
      </View>
      <View style={{ gap: 12 }}>
        <Section>Sélection</Section>
        <Ligne titre="Premier du lycée" detail={premier?.nom ?? 'À renseigner'} surToucher={() => router.push('/premier')} />
        <Ligne titre="Formation en IA" detail={`${retenus.length} sur ${PLACES_FORMATION} élèves retenus`} surToucher={() => router.push({ pathname: '/eleves', params: { voir: 'retenus' } })} />
        <Ligne titre="Tous les élèves" detail={pluriel(cours.eleves.length, 'élève')} surToucher={() => router.push('/eleves')} />
      </View>
      <View style={{ gap: 12 }}>
        <Section>Classes</Section>
        {classesDe(cours).map((c) => (
          <Ligne
            key={c} titre={c} detail={`${phrasePeriode(cours.periodes[c])}\n${pluriel(elevesDe(cours, c).length, 'élève')} · ${pluriel(joursNotes(cours, c).length, 'jour')} de cours`}
            surToucher={() => router.push({ pathname: '/eleves', params: { classe: c } })}
          />
        ))}
      </View>
      <View style={{ gap: 12 }}>
        <Section>Fichiers Excel</Section>
        <Bouton titre="Totaux par élève" icone="enregistrer" genre="clair" occupe={occupe === 'totaux'} onPress={() => lancer('totaux', () => donnerCsv('eleves.csv', csvEleves(cours, retenus)))} />
        <Bouton titre="Présences jour par jour" icone="enregistrer" genre="clair" occupe={occupe === 'jours'} onPress={() => lancer('jours', () => donnerCsv('presences.csv', csvJours(cours)))} />
      </View>
      <MentionTest />
    </Ecran>
  );
}
