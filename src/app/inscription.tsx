import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import type { ScrollView } from 'react-native';
import { Attente, Avis, Bouton, Ecran, Erreur } from '@/composants/base';
import { preparerPhoto, type TypePhoto } from '@/composants/champ-photo';
import { useDialogue } from '@/composants/dialogue';
import { ChampsDossier } from '@/composants/formulaire';
import { controler, formulaireVide, type Erreurs, type Formulaire } from '@/domaine/formulaire';
import { inscriptionsPossibles } from '@/domaine/quiz';
import { cleEleve, pluriel } from '@/domaine/texte';
import type { Enseignant, Identite } from '@/domaine/types';
import { messageDe } from '@/etat/crochets';
import { file, useDonnees } from '@/etat/donnees';
import { garderDernier, lireEnseignant } from '@/etat/enseignant';
import { photoOubliee } from '@/plateforme/photo';
import { ecrireObjet, effacer, lireObjet } from '@/plateforme/stockage';
import { service } from '@/services';

type Brouillon = { le: number; mode: string; champ: TypePhoto; formulaire: Formulaire };
const CLE = 'brouillon';
const ATTENTE_MAX = 20_000;

export default function Inscription() {
  const { par } = useLocalSearchParams<{ par?: string }>();
  const mode = par === 'enseignant' ? 'enseignant' : 'eleve';
  const { concours, decalage, eleves, enLigne } = useDonnees();
  const demander = useDialogue();
  const [f, setF] = useState<Formulaire | null>(null);
  const [enseignant, setEnseignant] = useState<Enseignant | null | undefined>(undefined);
  const [erreurs, setErreurs] = useState<Erreurs>({});
  const [souci, setSouci] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [arrivee] = useState(() => Date.now());
  const enCours = useRef(false);
  const defile = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    let actif = true;
    (async () => {
      const m = mode === 'enseignant' ? await lireEnseignant() : null;
      let depart = formulaireVide(m ? { etablissement: m.dernier?.etablissement ?? m.enseignant.etablissement, classe: m.dernier?.classe ?? '' } : {});
      // Android a peut-être fermé l'application pendant la photo : on reprend la page où elle était.
      const b = await lireObjet<Brouillon>(CLE);
      await effacer(CLE);
      const oubliee = await photoOubliee().catch(() => null);
      if (b && b.mode === mode && oubliee && Date.now() - b.le < 30 * 60_000) {
        depart = b.formulaire;
        depart = { ...depart, ...(await preparerPhoto(b.champ, oubliee).catch(() => ({}))) };
      }
      if (!actif) return;
      setEnseignant(m?.enseignant ?? null);
      setF(depart);
    })();
    return () => { actif = false; };
  }, [mode]);

  if (!f || enseignant === undefined) return <Ecran titre="Inscription"><Attente /></Ecran>;
  if (mode === 'enseignant' && !enseignant) return <Redirect href="/enseignant" />;

  const changer = (x: Partial<Formulaire>) => {
    setF((avant) => avant && { ...avant, ...x });
    setErreurs((e) => Object.fromEntries(Object.entries(e).filter(([cle]) => !(cle in x))));
  };

  const dejaLa = async (i: Identite) => {
    if (file.contient(i) || eleves.some((e) => cleEleve(e) === cleEleve(i))) return true;
    if (!enLigne) return false;
    // Une panne ici ne bloque pas : l'organisateur verra quand même le doublon.
    return service.dejaInscrit(i).catch(() => false);
  };

  const inscrire = async () => {
    if (enCours.current) return;
    const r = controler(f);
    setErreurs(r.erreurs);
    setSouci(null);
    const manque = Object.keys(r.erreurs).length;
    if (manque) {
      setSouci(`Il reste ${pluriel(manque, 'chose')} à corriger, en rouge sur la page.`);
      if (r.erreurs.photo || r.erreurs.bulletin) defile.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    const identite = r.identite as Identite;
    enCours.current = true;
    setOccupe(true);
    try {
      if (await dejaLa(identite)) {
        const suite = await demander({
          titre: 'Cet élève semble déjà inscrit',
          texte: `${identite.prenom} ${identite.nom}, ${identite.classe}. Continue seulement si c'est un autre élève avec le même nom.`,
          oui: "C'est un autre élève", non: 'Annuler',
        });
        if (!suite) return;
      }
      const id = await file.ajouter(identite, enseignant, { photo: f.photo!, bulletin: f.bulletin!, vignette: f.vignette! });
      if (mode === 'enseignant') await garderDernier({ etablissement: identite.etablissement, classe: identite.classe });
      // Avec un réseau très lent, on n'attend pas plus : le dossier continue de partir tout seul.
      await Promise.race([file.envoyer(), new Promise((ok) => setTimeout(ok, ATTENTE_MAX))]);
      router.replace({ pathname: '/carte/[id]', params: { id, par: mode } });
    } catch (e) {
      setSouci(messageDe(e));
    } finally {
      enCours.current = false;
      setOccupe(false);
    }
  };

  const ferme = concours && !inscriptionsPossibles(concours, arrivee + decalage);
  const complet = concours?.placesRestantes === 0;
  if (ferme || complet)
    return <Ecran titre="Inscription"><Avis>{ferme ? 'Les inscriptions sont fermées.' : 'Toutes les places sont prises.'}</Avis></Ecran>;

  return (
    <Ecran titre={mode === 'enseignant' ? 'Inscrire un élève' : "Je m'inscris"} refDefile={defile}>
      <ChampsDossier
        valeur={f} changer={changer} erreurs={erreurs}
        avantChoix={(champ) => ecrireObjet(CLE, { le: Date.now(), mode, champ, formulaire: f } satisfies Brouillon)}
      />
      <Erreur texte={souci} />
      <Bouton titre="Inscrire" icone="ok" occupe={occupe} onPress={inscrire} />
    </Ecran>
  );
}
