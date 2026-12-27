import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Attente, Bouton, Carte, Champ, Ecran, Erreur, Puces, Texte, Titre, reculer } from '@/composants/base';
import { JoursDuCours } from '@/composants/calendrier';
import { ChampNumero } from '@/composants/champ-numero';
import { useDialogue } from '@/composants/dialogue';
import { ChoixPresence, DetailsSuivi, LegendePresence, marquePresence } from '@/composants/suivi';
import { couleurs } from '@/composants/theme';
import { classesDe, resumer, type Eleve } from '@/domaine/cours';
import { jourLisible } from '@/domaine/dates';
import { phraseResume } from '@/domaine/phrases';
import { INDICATIF, versInternational, type Numero } from '@/domaine/telephone';
import { propre } from '@/domaine/texte';
import { file, useCours, useNoter } from '@/etat/enseignant';

export default function PageEleve() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pret, cours } = useCours();
  if (!pret) return <Ecran titre="Élève"><Attente /></Ecran>;
  const e = cours.eleves.find((x) => x.id === id);
  return e ? <Fiche e={e} /> : <Redirect href="/" />;
}

function Fiche({ e }: { e: Eleve }) {
  const { cours, jours, noter, effacer } = useNoter(e.classe);
  const [choisis, setChoisis] = useState<string[]>([]);
  const [modifier, setModifier] = useState(false);
  const suivis = cours.suivis[e.id] ?? {};
  const seul = choisis.length === 1 ? choisis[0] : null;
  const memes = new Set(choisis.map((j) => suivis[j]?.presence ?? null));

  if (modifier) return <Modification e={e} classes={classesDe(cours)} fini={() => setModifier(false)} />;
  return (
    <Ecran titre="Élève">
      <View style={{ gap: 4 }}>
        <Titre>{e.nom}</Titre>
        <Texte couleur={couleurs.doux}>{[e.classe, e.etablissement].filter(Boolean).join(' · ')}</Texte>
        <Texte poids="demi">{phraseResume(resumer(cours, e))}</Texte>
        <Bouton titre="Modifier" icone="corriger" genre="lien" petit style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} onPress={() => setModifier(true)} />
      </View>
      {jours.length ? (
        <Carte>
          <Texte poids="demi">Sélectionnez un ou plusieurs jours</Texte>
          <JoursDuCours jours={jours} choisis={choisis} marque={(j) => marquePresence(suivis[j])} surJour={(j) => setChoisis(choisis.includes(j) ? choisis.filter((x) => x !== j) : [...choisis, j])} />
          <LegendePresence />
        </Carte>
      ) : null}
      {choisis.length ? (
        <Carte style={{ borderColor: couleurs.turquoise }}>
          <Texte poids="gras">{seul ? jourLisible(seul) : `${choisis.length} jours sélectionnés`}</Texte>
          <ChoixPresence valeur={memes.size === 1 ? [...memes][0] : null} pour={seul ? jourLisible(seul) : 'jours sélectionnés'} surChoix={(presence) => { noter([e.id], choisis, { presence }); if (!seul) setChoisis([]); }} />
          {seul && suivis[seul] ? <DetailsSuivi key={seul} suivi={suivis[seul]} changer={(x) => noter([e.id], [seul], x)} effacer={() => { effacer(e.id, seul); setChoisis([]); }} /> : null}
        </Carte>
      ) : null}
    </Ecran>
  );
}

function Modification({ e, classes, fini }: { e: Eleve; classes: string[]; fini: () => void }) {
  const demander = useDialogue();
  const [f, setF] = useState(e);
  const [tuteur, setTuteur] = useState<Numero>({ indicatif: INDICATIF, numero: e.tuteur });
  const [souci, setSouci] = useState<string | null>(null);
  const changer = (x: Partial<Eleve>) => setF((a) => ({ ...a, ...x }));

  const garder = async () => {
    const numero = tuteur.numero.trim() ? versInternational(tuteur.numero, tuteur.indicatif) : '';
    if (!propre(f.nom)) return setSouci('Écrivez le nom et le prénom.');
    if (numero === null) return setSouci('Le numéro du tuteur doit avoir 9 chiffres.');
    await file.noter([{ type: 'eleve', eleve: { ...f, nom: propre(f.nom), etablissement: propre(f.etablissement), tuteur: numero } }]);
    fini();
  };
  const retirer = async () => {
    if (!(await demander({ titre: `Retirer ${e.nom} ?`, texte: 'Ses présences et ses notes seront effacées.', oui: 'Retirer', danger: true }))) return;
    reculer();
    await file.noter([{ type: 'retirer', eleveId: e.id }]);
  };

  return (
    <Ecran titre="Modifier l'élève" retour={false} pied={<><Erreur texte={souci} /><Bouton titre="Enregistrer" icone="ok" onPress={garder} /><Bouton titre="Annuler" genre="lien" petit onPress={fini} /></>}>
      <Champ titre="Nom et prénom" value={f.nom} onChangeText={(nom) => changer({ nom })} autoCapitalize="words" autoCorrect={false} maxLength={80} />
      <View style={{ gap: 8 }}>
        <Texte poids="demi">Classe</Texte>
        <Puces choix={classes.map((c) => ({ cle: c, nom: c }))} valeur={f.classe} surChoix={(classe) => changer({ classe })} />
      </View>
      <View style={{ gap: 8 }}>
        <Texte poids="demi">Sexe</Texte>
        <Puces choix={[{ cle: 'F', nom: 'Fille' }, { cle: 'G', nom: 'Garçon' }]} valeur={f.sexe} surChoix={(sexe) => changer({ sexe: sexe === f.sexe ? null : sexe })} />
      </View>
      <Champ titre="Établissement" value={f.etablissement} onChangeText={(etablissement) => changer({ etablissement })} autoCapitalize="words" maxLength={80} />
      <ChampNumero titre="Téléphone du tuteur" valeur={tuteur} surChange={setTuteur} />
      <Bouton titre="Retirer cet élève" icone="poubelle" genre="danger" petit onPress={retirer} />
    </Ecran>
  );
}
