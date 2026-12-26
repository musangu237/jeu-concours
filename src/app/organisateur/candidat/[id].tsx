import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Attente, Avis, Bouton, Carte, Case, Champ, Ecran, Erreur, Statut, Texte, Titre, reculer } from '@/composants/base';
import { useDialogue } from '@/composants/dialogue';
import { ImagePleinEcran } from '@/composants/image-zoom';
import { useLiens } from '@/composants/liens';
import { PhotoEleve } from '@/composants/photo-eleve';
import { couleurs } from '@/composants/theme';
import { dateLisible, dureeLisible } from '@/domaine/dates';
import { messageBonjour, messageCarte, messageCorrection } from '@/domaine/messages';
import { afficherTelephone } from '@/domaine/telephone';
import { afficherCode } from '@/domaine/texte';
import { ELEMENTS, type Candidat, type Decision, type Element } from '@/domaine/types';
import { useCharge } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { useAction } from '@/etat/organisateur';
import { service } from '@/services';

export default function FicheCandidat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { donnees: c, erreur, recharger } = useCharge(useCallback(() => service.candidat(id), [id]));
  if (!c) return <Ecran titre="Candidat">{erreur ? <Avis genre="erreur">{erreur}</Avis> : <Attente />}</Ecran>;
  return <Fiche key={c.id} c={c} recharger={recharger} />;
}

function Fiche({ c, recharger }: { c: Candidat; recharger: () => void }) {
  const { concours } = useDonnees();
  const { whatsapp, appeler } = useLiens();
  const demander = useDialogue();
  const { occupe, lancer } = useAction();
  const [zoom, setZoom] = useState<'photo' | 'bulletin' | null>(null);
  const [mode, setMode] = useState<'corriger' | 'refuser' | null>(null);
  const [moyenne, setMoyenne] = useState(c.moyenne === null ? '' : String(c.moyenne).replace('.', ','));
  const [souci, setSouci] = useState<string | null>(null);
  const nom = concours?.nom ?? 'Jeu Concours';

  const decider = async (d: Decision) => {
    if (await lancer(d.type, () => service.decider(c.id, d))) { setMode(null); recharger(); }
  };
  const valider = () => {
    const m = moyenne.trim() ? Number(moyenne.trim().replace(',', '.')) : null;
    if (m !== null && !(m >= 0 && m <= 20)) return setSouci('La moyenne va de 0 à 20.');
    setSouci(null);
    void decider({ type: 'valider', moyenne: m });
  };
  const supprimer = async () => {
    const texte = `Le dossier de ${c.prenom} ${c.nom}, ses photos et son résultat seront effacés pour toujours.`;
    if (!(await demander({ titre: 'Supprimer ce candidat ?', texte, oui: 'Supprimer', danger: true }))) return;
    if (await lancer('supprimer', () => service.supprimer(c.id))) reculer();
  };

  return (
    <Ecran titre="Candidat">
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <PhotoEleve id={c.id} uri={c.vignette} prenom={c.prenom} nom={c.nom} taille={84} />
        <View style={{ flex: 1, gap: 4 }}>
          <Titre taille={22}>{c.prenom} {c.nom}</Titre>
          <Texte couleur={couleurs.doux}>{c.classe} · {c.etablissement}</Texte>
          <Statut statut={c.statut} />
        </View>
      </View>
      {c.homonyme ? <Avis genre="erreur">{"Peut-être en double : un autre dossier a les mêmes nom, prénom, établissement et classe."}</Avis> : null}
      {c.motif ? <Avis genre="erreur">Motif : {c.motif}</Avis> : null}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Vue titre="Photo" uri={c.photo} ouvrir={() => setZoom('photo')} />
        <Vue titre="Bulletin" uri={c.bulletin} ouvrir={() => setZoom('bulletin')} />
      </View>
      <ImagePleinEcran uri={zoom && c[zoom]} titre={zoom === 'photo' ? "Photo de l'élève" : 'Bulletin'} fermer={() => setZoom(null)} />

      <Carte>
        <Champ titre="Moyenne lue sur le bulletin (facultatif)" value={moyenne} onChangeText={setMoyenne} keyboardType="decimal-pad" maxLength={5} placeholder="Exemple : 14,5" />
        <Erreur texte={souci} />
        <Bouton titre={c.statut === 'valide' ? 'Garder la moyenne' : 'Valider le dossier'} icone="ok" occupe={occupe === 'valider'} onPress={valider} />
        {mode === 'corriger' ? <DemandeCorrection c={c} occupe={occupe === 'corriger'} envoyer={decider} />
          : <Bouton titre="Demander une correction" icone="corriger" genre="clair" onPress={() => setMode('corriger')} />}
        {mode === 'refuser' ? <Refus occupe={occupe === 'refuser'} envoyer={decider} />
          : c.statut === 'refuse' ? null : <Bouton titre="Refuser" icone="fermer" genre="danger" onPress={() => setMode('refuser')} />}
      </Carte>

      <Carte>
        <Numero titre="WhatsApp" numero={c.whatsapp} />
        <Numero titre="Téléphone" numero={c.telephone} />
        <Numero titre="Tuteur" numero={c.tuteur} />
        <View style={styles.rangee}>
          <Bouton titre="Appeler" icone="appel" petit style={{ flexGrow: 1 }} onPress={() => appeler(c.telephone)} />
          <Bouton titre="Appeler le tuteur" icone="appel" petit style={{ flexGrow: 1 }} onPress={() => appeler(c.tuteur)} />
          <Bouton titre="WhatsApp" icone="whatsapp" petit style={{ flexGrow: 1 }} onPress={() => whatsapp(c.statut === 'a_corriger' && c.motif ? messageCorrection(nom, c, c.motif) : messageBonjour(nom, concours?.organisateurNom ?? "l'organisateur", c), c.whatsapp)} />
          <Bouton titre="Renvoyer le code" icone="code" petit style={{ flexGrow: 1 }} onPress={() => whatsapp(messageCarte(nom, c), c.whatsapp)} />
        </View>
      </Carte>

      <Carte>
        <Texte>Code : <Texte poids="gras" selectable>{afficherCode(c.code)}</Texte></Texte>
        <Texte>Inscrit le {dateLisible(c.inscritLe)}</Texte>
        {c.enseignantComplet ? (
          <>
            <Texte>Inscrit par {c.enseignantComplet.nom}, {c.enseignantComplet.etablissement}</Texte>
            <Bouton titre="WhatsApp de l'enseignant" icone="whatsapp" genre="clair" petit onPress={() => whatsapp(messageBonjour(nom, concours?.organisateurNom ?? "l'organisateur", c), c.enseignantComplet!.whatsapp)} />
          </>
        ) : <Texte>{"Inscrit par l'élève"}</Texte>}
        {c.resultat ? <Texte>Quiz : {c.resultat.score}/{c.resultat.total} en {dureeLisible(c.resultat.dureeMs)}, rang {c.resultat.rang}</Texte> : null}
      </Carte>

      <Bouton titre="Supprimer ce candidat" icone="poubelle" genre="danger" occupe={occupe === 'supprimer'} onPress={supprimer} />
    </Ecran>
  );
}

function Vue({ titre, uri, ouvrir }: { titre: string; uri: string | null; ouvrir: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${titre} en plein écran`} disabled={!uri} onPress={ouvrir} style={{ flex: 1, gap: 6 }}>
      <Texte poids="demi">{titre}</Texte>
      {uri ? <Image source={{ uri }} style={styles.vue} resizeMode="cover" /> : <View style={[styles.vue, styles.vide]}><Texte taille={14} couleur={couleurs.doux} centre>{"Pas d'image (exemple)"}</Texte></View>}
    </Pressable>
  );
}

const Numero = ({ titre, numero }: { titre: string; numero: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
    <Texte couleur={couleurs.doux}>{titre}</Texte>
    <Texte poids="demi" selectable>{afficherTelephone(numero)}</Texte>
  </View>
);

function DemandeCorrection({ c, occupe, envoyer }: { c: Candidat; occupe: boolean; envoyer: (d: Decision) => void }) {
  const [elements, setElements] = useState<Element[]>(c.aCorriger);
  const [motif, setMotif] = useState('');
  return (
    <View style={styles.bloc}>
      <Texte poids="demi">Que faut-il corriger ?</Texte>
      {ELEMENTS.map((e) => (
        <Case key={e.cle} titre={e.nom} valeur={elements.includes(e.cle)} surChange={(v) => setElements((a) => (v ? [...a, e.cle] : a.filter((x) => x !== e.cle)))} />
      ))}
      <Champ titre="Motif pour l'élève" value={motif} onChangeText={setMotif} placeholder="Exemple : le bulletin est flou" maxLength={200} />
      <Bouton titre="Envoyer la demande" occupe={occupe} bloque={!elements.length || !motif.trim()} onPress={() => envoyer({ type: 'corriger', elements, motif })} />
    </View>
  );
}

function Refus({ occupe, envoyer }: { occupe: boolean; envoyer: (d: Decision) => void }) {
  const [motif, setMotif] = useState('');
  return (
    <View style={styles.bloc}>
      <Champ titre="Motif du refus (facultatif)" value={motif} onChangeText={setMotif} maxLength={200} />
      <Bouton titre="Refuser le dossier" icone="fermer" genre="danger" occupe={occupe} onPress={() => envoyer({ type: 'refuser', motif })} />
    </View>
  );
}

const styles = StyleSheet.create({
  rangee: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  vue: { height: 170, borderRadius: 16, backgroundColor: couleurs.gris },
  vide: { alignItems: 'center', justifyContent: 'center', padding: 10 },
  bloc: { gap: 10, backgroundColor: couleurs.gris, borderRadius: 16, padding: 14 },
});
