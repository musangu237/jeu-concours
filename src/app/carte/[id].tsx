import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';
import { Attente, Avis, Bouton, Ecran, Statut, Titre } from '@/composants/base';
import { CarteCandidat } from '@/composants/carte-candidat';
import { useDialogue } from '@/composants/dialogue';
import { useLiens } from '@/composants/liens';
import { PhotoEleve, useVignette } from '@/composants/photo-eleve';
import { messageCarte } from '@/domaine/messages';
import { afficherCode } from '@/domaine/texte';
import type { EleveVue } from '@/domaine/types';
import { messageDe } from '@/etat/crochets';
import { file, useDonnees } from '@/etat/donnees';
import type { DossierEnAttente } from '@/etat/file-attente';
import { enregistrerCarte } from '@/plateforme/carte';

export default function PageCarte() {
  const { id, par } = useLocalSearchParams<{ id: string; par?: string }>();
  const { pret, eleves, attente } = useDonnees();
  const eleve = eleves.find((e) => e.id === id);
  const dossier = attente.find((d) => d.id === id);
  const enseignant = par === 'enseignant' || !!eleve?.parEnseignant || !!dossier?.enseignant;
  const autre = () => router.replace(enseignant ? { pathname: '/inscription', params: { par: 'enseignant' } } : '/inscription');
  if (eleve) return <Recu eleve={eleve} autre={autre} />;
  if (dossier) return <EnRoute dossier={dossier} autre={autre} />;
  return pret ? <Redirect href="/" /> : <Ecran titre="Carte de candidat"><Attente /></Ecran>;
}

function Recu({ eleve: e, autre }: { eleve: EleveVue; autre: () => void }) {
  const { concours } = useDonnees();
  const vue = useRef<ComponentRef<typeof View>>(null);
  const demander = useDialogue();
  const { whatsapp } = useLiens();
  const vignette = useVignette(e.id, e.vignette);
  const [occupe, setOccupe] = useState(false);
  const nom = concours?.nom ?? 'Jeu Concours';

  const enregistrer = async () => {
    setOccupe(true);
    try {
      const texte = await enregistrerCarte(vue, { concours: nom, prenom: e.prenom, nom: e.nom, classe: e.classe, etablissement: e.etablissement, code: afficherCode(e.code), vignette });
      await demander({ titre: "C'est fait", texte, non: null });
    } catch (x) {
      await demander({ titre: 'Carte non enregistrée', texte: messageDe(x), non: null });
    } finally {
      setOccupe(false);
    }
  };

  return (
    <Ecran titre="Carte de candidat">
      <CarteCandidat ref={vue} eleve={e} concours={nom} />
      <View style={{ gap: 12 }}>
        <Bouton titre="Enregistrer la carte" icone="enregistrer" occupe={occupe} onPress={enregistrer} />
        <Bouton titre="Envoyer sur WhatsApp" icone="whatsapp" onPress={() => whatsapp(messageCarte(nom, e))} />
        <Bouton titre="Inscrire un autre élève" icone="plus" genre="clair" onPress={autre} />
        <Bouton titre="Accueil" genre="lien" onPress={() => router.dismissTo('/')} />
      </View>
    </Ecran>
  );
}

function EnRoute({ dossier: d, autre }: { dossier: DossierEnAttente; autre: () => void }) {
  const demander = useDialogue();
  const [occupe, setOccupe] = useState(false);
  const supprimer = async () => {
    const texte = "Il n'est pas encore arrivé chez l'organisateur. Ses photos seront effacées de ce téléphone.";
    if (!(await demander({ titre: `Supprimer le dossier de ${d.identite.prenom} ?`, texte, oui: 'Supprimer', danger: true }))) return;
    router.dismissTo('/');
    await file.supprimer(d.id);
  };
  const reessayer = async () => {
    setOccupe(true);
    await file.reessayer(d.id).finally(() => setOccupe(false));
  };
  return (
    <Ecran titre="Dossier à envoyer">
      <View style={{ alignItems: 'center', gap: 10 }}>
        <PhotoEleve id={d.id} uri={null} prenom={d.identite.prenom} nom={d.identite.nom} taille={132} />
        <Titre centre>{d.identite.prenom}</Titre>
        <View style={{ alignSelf: 'center' }}><Statut statut="a_envoyer" /></View>
      </View>
      {d.erreur ? <Avis genre="erreur">{d.erreur}</Avis> : <Avis>Le dossier est gardé sur ce téléphone. Il partira tout seul avec le réseau. Le code apparaîtra ici.</Avis>}
      <Bouton titre="Inscrire un autre élève" icone="plus" onPress={autre} />
      {d.erreur ? <Bouton titre="Réessayer" genre="clair" occupe={occupe} onPress={reessayer} /> : null}
      <Bouton titre="Accueil" genre="lien" onPress={() => router.dismissTo('/')} />
      {d.erreur ? <Bouton titre="Supprimer ce dossier" icone="poubelle" genre="danger" onPress={supprimer} /> : null}
    </Ecran>
  );
}
