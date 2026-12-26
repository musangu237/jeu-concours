import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Avis, Bouton, Ecran, Puces, Saisie, Statut, Texte } from '@/composants/base';
import { PhotoEleve } from '@/composants/photo-eleve';
import { couleurs } from '@/composants/theme';
import { CLASSES } from '@/domaine/classes';
import { pluriel } from '@/domaine/texte';
import { STATUTS, type Filtres, type ResumeCandidat, type Statut as TypeStatut } from '@/domaine/types';
import { messageDe, useCharge } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { service } from '@/services';

const PAGE = 40;
const TOUS = '';
const STATUTS_CHOIX = [{ cle: TOUS, nom: 'Tous' }, ...(['en_attente', 'a_corriger', 'valide', 'refuse'] as const).map((s) => ({ cle: s as string, nom: STATUTS[s] }))];
const chargerChoix = () => service.choixFiltres();

export default function Candidats() {
  const { statut } = useLocalSearchParams<{ statut?: string }>();
  const { concours } = useDonnees();
  const { donnees: choix } = useCharge(chargerChoix);
  const [f, setF] = useState<Filtres>({ statut: (statut as TypeStatut) || null });
  const [texte, setTexte] = useState('');
  const [plus, setPlus] = useState(false);
  const [r, setR] = useState<{ total: number; lignes: ResumeCandidat[] } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const demande = useRef(0);
  const nombre = useRef(PAGE);

  const lire = useCallback(async (debut: number, combien: number) => {
    const n = ++demande.current;
    try {
      const x = await service.candidats(f, debut, combien);
      if (n !== demande.current) return;
      setR((avant) => (debut && avant ? { total: x.total, lignes: [...avant.lignes, ...x.lignes] } : x));
      setErreur(null);
    } catch (e) {
      if (n === demande.current) setErreur(messageDe(e));
    }
  }, [f]);

  // Au retour d'un dossier, on relit autant de lignes qu'avant : la liste reste à sa place.
  useFocusEffect(useCallback(() => void lire(0, nombre.current), [lire]));
  useEffect(() => {
    const t = setTimeout(() => {
      nombre.current = PAGE;
      setF((a) => ((a.recherche ?? '') === texte ? a : { ...a, recherche: texte }));
    }, 250);
    return () => clearTimeout(t);
  }, [texte]);

  const suite = () => {
    if (!r || r.lignes.length >= r.total) return;
    nombre.current = r.lignes.length + PAGE;
    void lire(r.lignes.length, PAGE);
  };
  const filtrer = (x: Filtres) => { nombre.current = PAGE; setF((a) => ({ ...a, ...x })); };
  const filtresActifs = [f.classe, f.etablissement, f.enseignant].filter(Boolean).length;
  const enPuces = (l: string[]) => [{ cle: TOUS, nom: 'Tous' }, ...l.map((x) => ({ cle: x, nom: x }))];

  const entete = (
    <View style={{ gap: 14, paddingBottom: 14 }}>
      <Saisie accessibilityLabel="Rechercher" placeholder="Nom, code ou numéro" value={texte} onChangeText={setTexte} autoCorrect={false} />
      <Puces choix={STATUTS_CHOIX} valeur={f.statut ?? TOUS} surChoix={(s) => filtrer({ statut: (s as TypeStatut) || null })} />
      <Bouton titre={plus ? 'Cacher les filtres' : `Plus de filtres${filtresActifs ? ` (${filtresActifs})` : ''}`} icone="reglages" genre="clair" petit onPress={() => setPlus(!plus)} />
      {plus ? (
        <>
          <Texte poids="demi">Classe</Texte>
          <Puces choix={enPuces((concours?.classes ?? CLASSES).map((c) => c.nom))} valeur={f.classe ?? TOUS} surChoix={(c) => filtrer({ classe: c || null })} />
          <Texte poids="demi">Établissement</Texte>
          <Puces choix={enPuces(choix?.etablissements ?? [])} valeur={f.etablissement ?? TOUS} surChoix={(c) => filtrer({ etablissement: c || null })} />
          {choix?.enseignants.length ? <Texte poids="demi">Enseignant</Texte> : null}
          {choix?.enseignants.length ? <Puces choix={enPuces(choix.enseignants)} valeur={f.enseignant ?? TOUS} surChoix={(c) => filtrer({ enseignant: c || null })} /> : null}
        </>
      ) : null}
      {erreur ? <Avis genre="erreur">{erreur}</Avis> : null}
      {r ? <Texte couleur={couleurs.doux}>{pluriel(r.total, 'candidat')}</Texte> : <ActivityIndicator color={couleurs.fonce} />}
    </View>
  );

  return (
    <Ecran titre="Candidats" defile={false}>
      <FlatList
        data={r?.lignes ?? []}
        keyExtractor={(c) => c.id}
        ListHeaderComponent={entete}
        ItemSeparatorComponent={Espace}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onEndReached={suite}
        renderItem={({ item }) => <Ligne c={item} />}
      />
    </Ecran>
  );
}

const Espace = () => <View style={{ height: 10 }} />;

function Ligne({ c }: { c: ResumeCandidat }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${c.prenom} ${c.nom}`} onPress={() => router.push({ pathname: '/organisateur/candidat/[id]', params: { id: c.id } })} style={styles.ligne}>
      <PhotoEleve id={c.id} uri={c.vignette} prenom={c.prenom} nom={c.nom} taille={52} />
      <View style={{ flex: 1, gap: 3 }}>
        <Texte poids="demi">{c.prenom} {c.nom}</Texte>
        <Texte taille={14} couleur={couleurs.doux}>{c.classe} · {c.etablissement}</Texte>
        {c.enseignant ? <Texte taille={14} couleur={couleurs.doux}>Inscrit par {c.enseignant}</Texte> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <Statut statut={c.statut} />
          {c.homonyme ? <Texte taille={14} poids="demi" couleur={couleurs.rouge}>Peut-être en double</Texte> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', gap: 14, alignItems: 'center', borderWidth: 1.5, borderColor: couleurs.ligne, borderRadius: 18, padding: 12 },
});
