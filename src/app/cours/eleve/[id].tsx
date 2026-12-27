import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Attente, Bouton, Carte, Champ, Ecran, Erreur, Puces, Texte, Titre, reculer } from '@/composants/base';
import { Calendrier } from '@/composants/calendrier';
import { ChampNumero } from '@/composants/champ-numero';
import { useDialogue } from '@/composants/dialogue';
import { useLiens } from '@/composants/liens';
import { COULEURS_PRESENCE, ChoixPresence, DetailsSuivi } from '@/composants/suivi';
import { couleurs } from '@/composants/theme';
import { CLASSES } from '@/domaine/classes';
import { PRESENCES, joursDeClasse, nomAssiduite, phraseResume, resumer, type EleveCours, type Presence } from '@/domaine/cours';
import { jourLisible } from '@/domaine/dates';
import type { Numero } from '@/domaine/formulaire';
import { INDICATIF, afficherTelephone, versInternational } from '@/domaine/telephone';
import { pluriel, propre } from '@/domaine/texte';
import { useNoter } from '@/etat/cours';
import { fileCours, useCours, useDonnees } from '@/etat/donnees';

export default function PageEleve() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pret, acces, cours } = useCours();
  if (!pret) return <Ecran titre="Élève"><Attente /></Ecran>;
  const e = cours.eleves.find((x) => x.id === id);
  if (!acces || !e) return <Redirect href="/cours" />;
  return <Fiche e={e} />;
}

function Fiche({ e }: { e: EleveCours }) {
  const { cours, aujourdhui, noter, effacer } = useNoter();
  const { appeler } = useLiens();
  const [choisis, setChoisis] = useState<string[]>([]);
  const [modifier, setModifier] = useState(false);
  const suivis = cours.suivis[e.id] ?? {};
  const resume = resumer(suivis, joursDeClasse(cours, e.classe).length);
  const assiduite = nomAssiduite(resume.assiduite);
  const seul = choisis.length === 1 ? choisis[0] : null;
  const memes = new Set(choisis.map((j) => suivis[j]?.presence ?? null));
  const presence: Presence | null = memes.size === 1 ? [...memes][0] : null;

  if (modifier) return <Modification e={e} fini={() => setModifier(false)} />;
  return (
    <Ecran titre="Élève">
      <View style={{ gap: 4 }}>
        <Titre>{e.nom}</Titre>
        <Texte couleur={couleurs.doux}>{e.classe} · {e.etablissement}</Texte>
        <Texte poids="demi">{phraseResume(resume)}{assiduite ? ` · assiduité : ${assiduite.toLowerCase()}` : ''}</Texte>
        <Bouton titre="Modifier l'élève" icone="corriger" genre="lien" petit style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} onPress={() => setModifier(true)} />
      </View>
      <Carte>
        <Texte poids="demi">Touche un ou plusieurs jours, même passés.</Texte>
        <Calendrier
          aujourdhui={aujourdhui} choisis={choisis}
          surJour={(j) => setChoisis(choisis.includes(j) ? choisis.filter((x) => x !== j) : [...choisis, j])}
          marque={(j) => (suivis[j] ? { fond: COULEURS_PRESENCE[suivis[j].presence], mot: PRESENCES.find((p) => p.cle === suivis[j].presence)!.nom } : null)}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          {PRESENCES.map((p) => (
            <View key={p.cle} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 18, height: 18, borderRadius: 6, backgroundColor: COULEURS_PRESENCE[p.cle] }} />
              <Texte taille={14} couleur={couleurs.doux}>{p.nom}</Texte>
            </View>
          ))}
        </View>
      </Carte>
      {choisis.length ? (
        <Carte style={{ borderColor: couleurs.turquoise }}>
          <Texte poids="gras">{seul ? jourLisible(seul) : `${pluriel(choisis.length, 'jour')} choisis`}</Texte>
          <ChoixPresence valeur={presence} pour={seul ? jourLisible(seul) : 'les jours choisis'} surChoix={(p) => { noter([e.id], choisis, { presence: p }); if (!seul) setChoisis([]); }} />
          {seul && suivis[seul] ? <DetailsSuivi key={seul} suivi={suivis[seul]} changer={(x) => noter([e.id], [seul], x)} effacer={() => { effacer(e.id, [seul]); setChoisis([]); }} /> : null}
          {seul && suivis[seul]?.par ? <Texte taille={14} couleur={couleurs.doux}>Noté par {suivis[seul].par}</Texte> : null}
        </Carte>
      ) : null}
      {e.tuteur ? <Bouton titre={`Appeler le tuteur : ${afficherTelephone(e.tuteur)}`} icone="appel" genre="clair" petit onPress={() => appeler(e.tuteur)} /> : null}
    </Ecran>
  );
}

function Modification({ e, fini }: { e: EleveCours; fini: () => void }) {
  const { concours } = useDonnees();
  const demander = useDialogue();
  const [f, setF] = useState(e);
  const [tuteur, setTuteur] = useState<Numero>({ indicatif: INDICATIF, numero: e.tuteur });
  const [souci, setSouci] = useState<string | null>(null);
  const changer = (x: Partial<EleveCours>) => setF((a) => ({ ...a, ...x }));

  const garder = async () => {
    const numero = tuteur.numero.trim() ? versInternational(tuteur.numero, tuteur.indicatif) : '';
    if (!propre(f.nom) || !propre(f.etablissement)) return setSouci("Écris le nom et l'établissement.");
    if (numero === null) return setSouci('Vérifie le numéro du tuteur : 9 chiffres.');
    await fileCours.noter([{ type: 'eleve', eleve: { ...f, nom: propre(f.nom), etablissement: propre(f.etablissement), tuteur: numero } }]);
    fini();
  };
  const retirer = async () => {
    if (!(await demander({ titre: `Retirer ${e.nom} ?`, texte: 'Ses présences et ses notes seront effacées pour tous les enseignants.', oui: 'Retirer', danger: true }))) return;
    reculer();
    await fileCours.noter([{ type: 'retirer', eleveId: e.id }]);
  };

  return (
    <Ecran titre="Modifier l'élève" retour={false} pied={<><Erreur texte={souci} /><Bouton titre="Enregistrer" icone="ok" onPress={garder} /><Bouton titre="Annuler" genre="lien" petit onPress={fini} /></>}>
      <Champ titre="Nom et prénom" value={f.nom} onChangeText={(nom) => changer({ nom })} autoCapitalize="words" autoCorrect={false} maxLength={80} />
      <View style={{ gap: 8 }}>
        <Texte poids="demi">Classe</Texte>
        <Puces choix={(concours?.classes ?? CLASSES).map((c) => ({ cle: c.nom, nom: c.nom }))} valeur={f.classe} surChoix={(classe) => changer({ classe })} />
      </View>
      <Champ titre="Établissement" value={f.etablissement} onChangeText={(etablissement) => changer({ etablissement })} autoCapitalize="words" maxLength={80} />
      <View style={{ gap: 8 }}>
        <Texte poids="demi">Fille ou garçon (facultatif)</Texte>
        <Puces choix={[{ cle: 'F', nom: 'Fille' }, { cle: 'G', nom: 'Garçon' }]} valeur={f.sexe} surChoix={(sexe) => changer({ sexe: sexe === f.sexe ? null : sexe })} />
      </View>
      <ChampNumero titre="Numéro du tuteur (facultatif)" valeur={tuteur} surChange={setTuteur} />
      <Bouton titre="Retirer cet élève" icone="poubelle" genre="danger" onPress={retirer} />
    </Ecran>
  );
}
