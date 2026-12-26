import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STATUTS } from '@/domaine/types';
import { Icone, type NomIcone } from './icone';
import { couleurs, polices, statuts } from './theme';

type PropsTexte = TextProps & { taille?: number; poids?: keyof typeof polices; couleur?: string; centre?: boolean };

export function Texte({ taille = 17, poids = 'normal', couleur = couleurs.texte, centre, style, ...reste }: PropsTexte) {
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...reste}
      style={[{ fontFamily: polices[poids], fontSize: taille, lineHeight: Math.round(taille * 1.4), color: couleur, textAlign: centre ? 'center' : undefined }, style]}
    />
  );
}

export const Titre = (p: PropsTexte) => <Texte taille={24} poids="gras" accessibilityRole="header" {...p} />;

type PropsBouton = {
  titre: string;
  onPress: () => void;
  icone?: NomIcone;
  genre?: 'plein' | 'clair' | 'danger' | 'lien';
  occupe?: boolean;
  bloque?: boolean;
  petit?: boolean;
  aide?: string;
  style?: ViewStyle;
};

export function Bouton({ titre, onPress, icone, genre = 'plein', occupe, bloque, petit, aide, style }: PropsBouton) {
  const arret = !!(occupe || bloque);
  const encre = genre === 'danger' ? couleurs.rouge : genre === 'lien' ? couleurs.fonce : couleurs.texte;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titre}
      accessibilityState={{ disabled: arret, busy: !!occupe }}
      disabled={arret}
      onPress={onPress}
      style={({ pressed }) => [
        styles.bouton, petit && styles.petit, genre === 'plein' && styles.plein, genre === 'clair' && styles.clair,
        genre === 'danger' && styles.danger, genre === 'lien' && styles.lien,
        pressed && { opacity: 0.75 }, bloque && { opacity: 0.45 }, style,
      ]}>
      {occupe ? <ActivityIndicator color={encre} /> : icone ? <Icone nom={icone} couleur={encre} taille={petit ? 20 : 26} /> : null}
      <View style={{ flexShrink: 1 }}>
        <Texte taille={petit ? 15 : 19} poids="demi" couleur={encre} centre={!aide}>{titre}</Texte>
        {aide ? <Texte taille={14} couleur={encre}>{aide}</Texte> : null}
      </View>
    </Pressable>
  );
}

type PropsEcran = { titre?: string; retour?: boolean; children: ReactNode; defile?: boolean; pied?: ReactNode; refDefile?: React.Ref<React.ComponentRef<typeof ScrollView>> };

export function reculer() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function Ecran({ titre, retour = true, children, defile = true, pied, refDefile }: PropsEcran) {
  const bords = useSafeAreaInsets();
  const contenu = [styles.contenu, { paddingBottom: 32 + (pied ? 0 : bords.bottom) }];
  return (
    <View style={[styles.page, { paddingTop: bords.top }]}>
      {titre ? (
        <View style={styles.entete}>
          {retour ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Retour" onPress={reculer} hitSlop={8} style={styles.retour}>
              <Icone nom="retour" />
            </Pressable>
          ) : null}
          <Texte taille={20} poids="gras" accessibilityRole="header" style={{ flex: 1 }} numberOfLines={2}>{titre}</Texte>
        </View>
      ) : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {defile ? (
          <ScrollView ref={refDefile} style={{ flex: 1 }} contentContainerStyle={contenu} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        ) : (
          <View style={[styles.contenu, { flex: 1, paddingBottom: 0 }]}>{children}</View>
        )}
      </KeyboardAvoidingView>
      {pied ? <View style={[styles.pied, { paddingBottom: 12 + bords.bottom }]}>{pied}</View> : null}
    </View>
  );
}

export const Carte = ({ children, style }: { children: ReactNode; style?: ViewStyle }) => <View style={[styles.carte, style]}>{children}</View>;

export function Statut({ statut }: { statut: keyof typeof STATUTS }) {
  const c = statuts[statut];
  return (
    <View style={[styles.statut, { backgroundColor: c.fond }]}>
      <Texte taille={14} poids="demi" couleur={c.texte}>{STATUTS[statut]}</Texte>
    </View>
  );
}

export function Avis({ children, genre = 'info' }: { children: ReactNode; genre?: 'info' | 'erreur' }) {
  const erreur = genre === 'erreur';
  return (
    <View accessibilityLiveRegion="polite" style={[styles.avis, erreur && { backgroundColor: couleurs.rougePale }]}>
      <Texte taille={16} couleur={erreur ? couleurs.rouge : couleurs.texte}>{children}</Texte>
    </View>
  );
}

export const Erreur = ({ texte }: { texte?: string | null }) =>
  texte ? <Texte taille={15} poids="demi" couleur={couleurs.rouge}>{texte}</Texte> : null;

type PropsChamp = TextInputProps & { titre: string; erreur?: string | null };

export function Champ({ titre, erreur, style, ...reste }: PropsChamp) {
  return (
    <View style={{ gap: 6 }}>
      <Texte poids="demi">{titre}</Texte>
      <Saisie accessibilityLabel={titre} erreur={!!erreur} style={style} {...reste} />
      <Erreur texte={erreur} />
    </View>
  );
}

export function Saisie({ erreur, style, ...reste }: TextInputProps & { erreur?: boolean }) {
  return (
    <TextInput
      placeholderTextColor={couleurs.doux}
      maxFontSizeMultiplier={1.4}
      {...reste}
      style={[styles.saisie, erreur && { borderColor: couleurs.rouge }, reste.multiline && styles.multi, style]}
    />
  );
}

export function Puces<T extends string>({ choix, valeur, surChoix }: { choix: { cle: T; nom: string }[]; valeur: T | null; surChoix: (v: T) => void }) {
  return (
    <View style={styles.puces}>
      {choix.map((c) => {
        const actif = c.cle === valeur;
        return (
          <Pressable
            key={c.cle}
            accessibilityRole="radio"
            accessibilityLabel={c.nom}
            aria-checked={actif}
            onPress={() => surChoix(c.cle)}
            style={[styles.puce, actif && { backgroundColor: couleurs.turquoise, borderColor: couleurs.turquoise }]}>
            <Texte taille={16} poids={actif ? 'demi' : 'normal'}>{c.nom}</Texte>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Case({ titre, valeur, surChange, erreur }: { titre: string; valeur: boolean; surChange: (v: boolean) => void; erreur?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Pressable accessibilityRole="checkbox" accessibilityLabel={titre} aria-checked={valeur} onPress={() => surChange(!valeur)} style={styles.case}>
        <View style={[styles.coche, valeur && { backgroundColor: couleurs.turquoise, borderColor: couleurs.turquoise }, erreur ? { borderColor: couleurs.rouge } : null]}>
          {valeur ? <Icone nom="ok" taille={22} /> : null}
        </View>
        <Texte taille={18} poids="demi" style={{ flex: 1 }}>{titre}</Texte>
      </Pressable>
      <Erreur texte={erreur} />
    </View>
  );
}

export const Attente = () => <ActivityIndicator size="large" color={couleurs.fonce} style={{ marginVertical: 40 }} />;

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: couleurs.fond },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 60, paddingHorizontal: 16, width: '100%', maxWidth: 640, alignSelf: 'center' },
  retour: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: -12 },
  contenu: { paddingHorizontal: 20, paddingTop: 12, gap: 18, width: '100%', maxWidth: 640, alignSelf: 'center' },
  pied: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderColor: couleurs.ligne, width: '100%', maxWidth: 640, alignSelf: 'center', gap: 10 },
  bouton: { minHeight: 64, borderRadius: 18, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  petit: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, gap: 8 },
  plein: { backgroundColor: couleurs.turquoise },
  clair: { backgroundColor: couleurs.fond, borderWidth: 2, borderColor: couleurs.turquoise },
  danger: { backgroundColor: couleurs.rougePale },
  lien: { minHeight: 48 },
  carte: { borderWidth: 1.5, borderColor: couleurs.ligne, borderRadius: 18, padding: 16, gap: 10, backgroundColor: couleurs.fond },
  statut: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 },
  avis: { backgroundColor: couleurs.pale, borderRadius: 14, padding: 14 },
  saisie: { minHeight: 56, borderWidth: 2, borderColor: couleurs.ligne, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontFamily: polices.normal, fontSize: 18, color: couleurs.texte, backgroundColor: couleurs.fond },
  multi: { minHeight: 120, textAlignVertical: 'top' },
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  puce: { minHeight: 48, minWidth: 64, paddingHorizontal: 16, borderRadius: 14, borderWidth: 2, borderColor: couleurs.ligne, alignItems: 'center', justifyContent: 'center' },
  case: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  coche: { width: 36, height: 36, borderRadius: 10, borderWidth: 2.5, borderColor: couleurs.doux, alignItems: 'center', justifyContent: 'center' },
});
