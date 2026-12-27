import { useState } from 'react';
import { View } from 'react-native';
import { Attente, Avis, Bouton, Carte, Champ, Ecran, Puces, Texte } from '@/composants/base';
import { useDialogue } from '@/composants/dialogue';
import { useLiens } from '@/composants/liens';
import { couleurs } from '@/composants/theme';
import { CLASSES } from '@/domaine/classes';
import { elevesDe, joursDeClasse, nomAssiduite, phraseResume, resumer } from '@/domaine/cours';
import { csvCours, csvCoursJours } from '@/domaine/csv';
import { messageCodeCours } from '@/domaine/messages';
import { pluriel } from '@/domaine/texte';
import { useCharge } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { useAction } from '@/etat/organisateur';
import { donnerCsv } from '@/plateforme/fichiers';
import { service } from '@/services';

const charger = () => service.coursOrganisateur();

export default function CoursOrganisateur() {
  const { donnees, erreur, recharger } = useCharge(charger);
  const { concours } = useDonnees();
  const { occupe, lancer } = useAction();
  const { whatsapp } = useLiens();
  const demander = useDialogue();
  const [choix, setChoix] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState<string | null>(null);
  if (!donnees) return <Ecran titre="Cours">{erreur ? <Avis genre="erreur">{erreur}</Avis> : <Attente />}</Ecran>;

  const { cours, code } = donnees;
  const classes = concours?.classes ?? CLASSES;
  const occupees = classes.filter((c) => cours.eleves.some((e) => e.classe === c.nom));
  const classe = occupees.some((c) => c.nom === choix) ? choix : (occupees[0]?.nom ?? null);
  const eleves = classe ? elevesDe(cours, classe) : [];
  const jours = classe ? joursDeClasse(cours, classe).length : 0;
  const changerCode = async () => {
    if (!(await demander({ titre: 'Changer le code ?', texte: 'Tous les enseignants devront entrer le nouveau code.', oui: 'Changer' }))) return;
    if (await lancer('code', () => service.changerCodeCours(nouveau!))) { setNouveau(null); recharger(); }
  };

  return (
    <Ecran titre="Cours de remise à niveau">
      <Carte style={{ backgroundColor: couleurs.pale, borderColor: couleurs.turquoise }}>
        <Texte>Code des enseignants : <Texte taille={22} poids="gras" selectable>{code}</Texte></Texte>
        <Texte taille={15}>Donne-le seulement aux enseignants des cours.</Texte>
        <Bouton titre="Envoyer le code" icone="whatsapp" petit onPress={() => whatsapp(messageCodeCours(concours?.nom ?? 'Jeu Concours', code))} />
        {nouveau === null ? <Bouton titre="Changer le code" genre="lien" petit onPress={() => setNouveau('')} /> : (
          <>
            <Champ titre="Nouveau code à 6 chiffres" value={nouveau} onChangeText={(t) => setNouveau(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" />
            <Bouton titre="Garder ce code" petit bloque={nouveau.length < 6} occupe={occupe === 'code'} onPress={changerCode} />
          </>
        )}
      </Carte>
      <Texte taille={20} poids="gras">{pluriel(cours.eleves.length, 'élève')}</Texte>
      {cours.eleves.length ? (
        <>
          <Bouton titre="Élèves et totaux pour Excel" icone="enregistrer" genre="clair" occupe={occupe === 'totaux'} onPress={() => lancer('totaux', () => donnerCsv('cours-totaux.csv', csvCours(cours, classes)))} />
          <Bouton titre="Jour par jour pour Excel" icone="enregistrer" genre="clair" occupe={occupe === 'jours'} onPress={() => lancer('jours', () => donnerCsv('cours-jours.csv', csvCoursJours(cours, classes)))} />
          <Puces choix={occupees.map((c) => ({ cle: c.nom, nom: c.nom }))} valeur={classe} surChoix={setChoix} />
          <Texte couleur={couleurs.doux}>{pluriel(eleves.length, 'élève')}, {pluriel(jours, 'jour')} de cours</Texte>
        </>
      ) : <Texte couleur={couleurs.doux}>Les enseignants n&apos;ont encore ajouté aucun élève.</Texte>}
      {eleves.map((e) => {
        const r = resumer(cours.suivis[e.id], jours);
        const assiduite = nomAssiduite(r.assiduite);
        return (
          <View key={e.id} style={{ borderBottomWidth: 1, borderColor: couleurs.ligne, paddingBottom: 12, gap: 2 }}>
            <Texte poids="demi">{e.nom}</Texte>
            <Texte taille={15} couleur={couleurs.doux}>{phraseResume(r)}</Texte>
            <Texte taille={15} couleur={couleurs.doux}>{[r.retards ? pluriel(r.retards, 'retard') : '', r.absents ? pluriel(r.absents, 'absence') : '', assiduite ? `assiduité : ${assiduite.toLowerCase()}` : ''].filter(Boolean).join(' · ')}</Texte>
          </View>
        );
      })}
    </Ecran>
  );
}
