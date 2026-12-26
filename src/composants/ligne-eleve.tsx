import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { etatQuiz } from '@/domaine/quiz';
import type { Concours, EleveVue } from '@/domaine/types';
import type { DossierEnAttente } from '@/etat/file-attente';
import { Statut, Texte } from './base';
import { Icone } from './icone';
import { PhotoEleve } from './photo-eleve';
import { couleurs } from './theme';

const peutJouer = (e: EleveVue, concours: Concours | null, maintenant: number) =>
  e.statut === 'valide' && !!concours && (e.quiz === 'en_cours' || (e.quiz === 'a_faire' && etatQuiz(concours, maintenant) === 'ouvert'));

/** Toucher un élève : le quiz s'il est ouvert pour lui, sinon son dossier. */
export function LigneEleve({ eleve: e, concours, maintenant, detail, action }: { eleve: EleveVue; concours: Concours | null; maintenant: number; detail?: string; action?: ReactNode }) {
  const jouer = peutJouer(e, concours, maintenant);
  return (
    <View style={styles.ligne}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${e.prenom}, ${e.classe}`}
        style={styles.touche}
        onPress={() => router.push({ pathname: jouer ? '/quiz/[id]' : '/dossier/[id]', params: { id: e.id } })}>
        <PhotoEleve id={e.id} uri={e.vignette} prenom={e.prenom} nom={e.nom} />
        <View style={styles.milieu}>
          <Texte taille={19} poids="demi">{e.prenom}</Texte>
          <Texte taille={15} couleur={couleurs.doux}>{detail ?? e.classe}</Texte>
          {jouer ? (
            <View style={styles.jouer}><Icone nom="jouer" taille={16} /><Texte taille={15} poids="demi">{e.quiz === 'en_cours' ? 'Reprendre le quiz' : 'Jouer au quiz'}</Texte></View>
          ) : <Statut statut={e.statut} />}
        </View>
        <Icone nom="suite" couleur={couleurs.doux} />
      </Pressable>
      {action}
    </View>
  );
}

export function LigneAttente({ dossier: d }: { dossier: DossierEnAttente }) {
  return (
    <View style={styles.ligne}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${d.identite.prenom}, ${d.identite.classe}`} style={styles.touche} onPress={() => router.push({ pathname: '/carte/[id]', params: { id: d.id } })}>
        <PhotoEleve id={d.id} uri={null} prenom={d.identite.prenom} nom={d.identite.nom} />
        <View style={styles.milieu}>
          <Texte taille={19} poids="demi">{d.identite.prenom}</Texte>
          <Texte taille={15} couleur={couleurs.doux}>{d.identite.classe}</Texte>
          <Statut statut="a_envoyer" />
          {d.erreur ? <Texte taille={15} couleur={couleurs.rouge}>{d.erreur}</Texte> : null}
        </View>
        <Icone nom="suite" couleur={couleurs.doux} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: { borderWidth: 1.5, borderColor: couleurs.ligne, borderRadius: 18, overflow: 'hidden' },
  touche: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  milieu: { flex: 1, gap: 4 },
  jouer: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: couleurs.jaune, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 },
});
