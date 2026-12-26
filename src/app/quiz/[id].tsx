import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Attente, Avis, Bouton, Ecran, Erreur, Texte, Titre, reculer } from '@/composants/base';
import { Icone } from '@/composants/icone';
import { PhotoEleve } from '@/composants/photo-eleve';
import { couleurs } from '@/composants/theme';
import { chrono } from '@/domaine/dates';
import type { EleveVue, SessionQuiz } from '@/domaine/types';
import { messageDe, useMaintenant } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { ecrireObjet, effacer, lireObjet } from '@/plateforme/stockage';
import { ErreurService, service } from '@/services';

/** Copie gardée sur le téléphone : une coupure ne fait perdre ni la place ni les réponses. */
type Partie = { session: SessionQuiz; position: number };
const cle = (id: string) => `quiz:${id}`;

export default function PageQuiz() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pret, eleves } = useDonnees();
  const [partie, setPartie] = useState<Partie | null>(null);
  const [fini, setFini] = useState(false);
  const e = eleves.find((x) => x.id === id);
  if (!e) return pret ? <Redirect href="/" /> : <Ecran titre="Quiz"><Attente /></Ecran>;
  if (fini) return <Fini eleve={e} />;
  if (partie) return <Questions eleve={e} depart={partie} finir={() => setFini(true)} />;
  return <CestToi eleve={e} commencer={setPartie} />;
}

function CestToi({ eleve: e, commencer }: { eleve: EleveVue; commencer: (p: Partie) => void }) {
  const [occupe, setOccupe] = useState(false);
  const [souci, setSouci] = useState<string | null>(null);
  const { actualiser } = useDonnees();

  const oui = async () => {
    setOccupe(true);
    setSouci(null);
    const locale = await lireObjet<Partie>(cle(e.id));
    try {
      const session = await service.demarrerQuiz(e.id);
      // Le téléphone a parfois plus de réponses que le serveur, après une coupure de réseau.
      const reponses = { ...locale?.session.reponses, ...session.reponses };
      const sansReponse = session.questions.findIndex((q) => reponses[q.id] === undefined);
      const position = locale?.position ?? (sansReponse < 0 ? session.questions.length - 1 : sansReponse);
      const p = { session: { ...session, reponses }, position };
      await ecrireObjet(cle(e.id), p);
      commencer(p);
    } catch (x) {
      if (locale && x instanceof ErreurService && x.code === 'reseau') return commencer(locale);
      setSouci(messageDe(x));
      setOccupe(false);
      void actualiser();
    }
  };

  return (
    <Ecran titre="Quiz">
      <View style={{ alignItems: 'center', gap: 14, paddingTop: 12 }}>
        <PhotoEleve id={e.id} uri={e.vignette} prenom={e.prenom} nom={e.nom} taille={180} />
        <Titre taille={30} centre>{e.prenom}</Titre>
        <Titre centre>{"C'est bien toi ?"}</Titre>
      </View>
      <Avis>{e.quiz === 'en_cours' ? 'Le quiz est déjà commencé. Le temps continue !' : '20 questions. 10 minutes au total. Un seul essai. Le temps ne s’arrête pas, même si tu fermes la page.'}</Avis>
      <Erreur texte={souci} />
      <Bouton titre={e.quiz === 'en_cours' ? "Oui, je reprends" : "Oui, je commence"} icone="jouer" occupe={occupe} onPress={oui} />
      <Bouton titre="Non, ce n'est pas moi" genre="clair" onPress={reculer} />
    </Ecran>
  );
}

function Questions({ eleve: e, depart, finir }: { eleve: EleveVue; depart: Partie; finir: () => void }) {
  const { decalage, actualiser } = useDonnees();
  const { questions, fin } = depart.session;
  const [position, setPosition] = useState(Math.min(depart.position, questions.length));
  const [reponses, setReponses] = useState(depart.session.reponses);
  const [choix, setChoix] = useState<string | null>(null);
  const [souci, setSouci] = useState(false);
  const envoi = useRef(false);
  const maintenant = useMaintenant(decalage);
  const reste = Date.parse(fin) - maintenant;
  const termine = position >= questions.length || reste <= 0;

  const terminer = useCallback(async () => {
    if (envoi.current) return;
    envoi.current = true;
    try {
      await service.terminerQuiz(e.id, reponses);
      await effacer(cle(e.id));
      await actualiser();
      finir();
    } catch {
      setSouci(true);
      envoi.current = false;
    }
  }, [e.id, reponses, actualiser, finir]);

  useEffect(() => {
    if (!termine) return;
    const premier = setTimeout(terminer, 0);
    const t = setInterval(terminer, 4000);
    return () => { clearTimeout(premier); clearInterval(t); };
  }, [termine, terminer]);

  if (termine)
    return (
      <Ecran titre="Quiz" retour={false}>
        <Attente />
        <Titre centre>{reste <= 0 ? 'Le temps est fini.' : 'Tes réponses partent...'}</Titre>
        {souci ? <Avis genre="erreur">Pas de réseau. Garde cette page ouverte : tes réponses partiront toutes seules.</Avis> : null}
      </Ecran>
    );

  const q = questions[position];
  const suivante = () => {
    const nouvelles = choix === null ? reponses : { ...reponses, [q.id]: choix };
    setReponses(nouvelles);
    setChoix(null);
    setPosition(position + 1);
    void ecrireObjet(cle(e.id), { session: { ...depart.session, reponses: nouvelles }, position: position + 1 } satisfies Partie);
    if (choix !== null) service.enregistrerReponses(e.id, nouvelles).catch(() => undefined);
  };
  const urgent = reste < 60_000;

  return (
    <Ecran pied={<Bouton titre={choix === null ? 'Passer' : position + 1 === questions.length ? 'Terminer' : 'Suivant'} genre={choix === null ? 'clair' : 'plein'} onPress={suivante} />}>
      <View style={styles.haut}>
        <View style={{ flexShrink: 1 }}>
          <Texte taille={15} couleur={couleurs.doux} numberOfLines={1}>{e.prenom}</Texte>
          <Texte poids="demi">Question {position + 1} sur {questions.length}</Texte>
        </View>
        <View accessibilityLabel={`Temps restant : ${chrono(reste)}`} style={[styles.chrono, urgent && { backgroundColor: couleurs.rougePale }]}>
          <Icone nom="chrono" taille={20} couleur={urgent ? couleurs.rouge : couleurs.texte} />
          <Texte taille={19} poids="gras" couleur={urgent ? couleurs.rouge : couleurs.texte} maxFontSizeMultiplier={1.1}>{chrono(reste)}</Texte>
        </View>
      </View>
      <View style={styles.barre}><View style={[styles.avance, { width: `${((position + 1) / questions.length) * 100}%` }]} /></View>
      <Titre taille={23} style={{ minHeight: 100 }}>{q.texte}</Titre>
      <View style={{ gap: 12 }}>
        {q.choix.map((c) => (
          <Pressable key={c.id} accessibilityRole="radio" accessibilityLabel={c.texte} aria-checked={choix === c.id} onPress={() => setChoix(c.id)} style={[styles.choix, choix === c.id && styles.choisi]}>
            <Texte taille={19} poids={choix === c.id ? 'demi' : 'normal'} style={{ flex: 1 }}>{c.texte}</Texte>
            {choix === c.id ? <Icone nom="ok" /> : null}
          </Pressable>
        ))}
      </View>
    </Ecran>
  );
}

function Fini({ eleve: e }: { eleve: EleveVue }) {
  return (
    <Ecran titre="Quiz" retour={false}>
      <View style={{ alignItems: 'center', gap: 14, paddingTop: 12 }}>
        <PhotoEleve id={e.id} uri={e.vignette} prenom={e.prenom} nom={e.nom} taille={140} />
        <Titre taille={28} centre>Bravo {e.prenom} !</Titre>
        <Texte taille={18} centre>{"Tes réponses sont bien arrivées. Le score et le rang apparaîtront quand l'organisateur publiera les résultats."}</Texte>
      </View>
      <Bouton titre="Accueil" onPress={() => router.dismissTo('/')} />
    </Ecran>
  );
}

const styles = StyleSheet.create({
  haut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 8 },
  chrono: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: couleurs.pale, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 6 },
  barre: { height: 10, borderRadius: 5, backgroundColor: couleurs.gris, overflow: 'hidden' },
  avance: { height: 10, borderRadius: 5, backgroundColor: couleurs.turquoise },
  choix: { minHeight: 66, borderRadius: 18, borderWidth: 2, borderColor: couleurs.ligne, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  choisi: { borderColor: couleurs.turquoise, backgroundColor: couleurs.pale },
});
