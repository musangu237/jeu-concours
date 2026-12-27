import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Attente, Avis, Ecran, Puces, Saisie, Texte } from '@/composants/base';
import { Icone } from '@/composants/icone';
import { couleurs } from '@/composants/theme';
import { PLACES_FORMATION, TRIS, classesDe, lignes, type Tri } from '@/domaine/cours';
import { phraseResume } from '@/domaine/phrases';
import { normaliser } from '@/domaine/texte';
import { useAction, useDonnees } from '@/etat/admin';
import { service } from '@/services/admin';

const TOUS = 'tous';
const RETENUS = 'retenus';

export default function Eleves() {
  const p = useLocalSearchParams<{ classe?: string; voir?: string }>();
  const { donnees: d, erreur, recharger } = useDonnees();
  const { lancer } = useAction();
  const [filtre, setFiltre] = useState(p.voir === RETENUS ? RETENUS : (p.classe ?? TOUS));
  const [tri, setTri] = useState<Tri>('nom');
  const [recherche, setRecherche] = useState('');
  if (!d) return <Ecran titre="Élèves">{erreur ? <Avis genre="erreur">{erreur}</Avis> : <Attente />}</Ecran>;

  const retenus = new Set(d.retenus);
  const mots = normaliser(recherche).split(' ').filter(Boolean);
  const visibles = lignes(d.cours, tri).filter(({ eleve: e }) =>
    (filtre === TOUS || (filtre === RETENUS ? retenus.has(e.id) : e.classe === filtre)) && mots.every((m) => normaliser(e.nom).includes(m)));
  const basculer = async (id: string) => {
    if (await lancer(id, () => service.retenir(id, !retenus.has(id)))) recharger();
  };

  return (
    <Ecran titre="Élèves" defile={false}>
      <FlatList
        data={visibles} keyExtractor={(l) => l.eleve.id} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={{ gap: 14, paddingBottom: 6 }}>
            <Saisie accessibilityLabel="Rechercher" placeholder="Rechercher un élève" value={recherche} onChangeText={setRecherche} autoCorrect={false} />
            <Puces choix={[{ cle: TOUS, nom: 'Tous' }, ...classesDe(d.cours).map((c) => ({ cle: c, nom: c })), { cle: RETENUS, nom: `Retenus ${retenus.size}/${PLACES_FORMATION}` }]} valeur={filtre} surChoix={setFiltre} />
            <View style={{ gap: 8 }}>
              <Texte poids="demi">Classer par</Texte>
              <Puces choix={TRIS} valeur={tri} surChoix={setTri} />
            </View>
          </View>
        }
        ListEmptyComponent={<Texte couleur={couleurs.doux}>Aucun élève.</Texte>}
        renderItem={({ item: { eleve: e, resume } }) => {
          const oui = retenus.has(e.id);
          return (
            <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: oui ? couleurs.turquoise : couleurs.ligne, backgroundColor: oui ? couleurs.pale : couleurs.fond, borderRadius: 18 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={e.nom} onPress={() => router.push({ pathname: '/eleve/[id]', params: { id: e.id } })} style={{ flex: 1, gap: 2, padding: 14 }}>
                <Texte taille={18} poids="demi">{e.nom}</Texte>
                <Texte taille={15} couleur={couleurs.doux}>{e.classe} · {phraseResume(resume)}</Texte>
              </Pressable>
              <Pressable accessibilityRole="checkbox" aria-checked={oui} accessibilityLabel={`Retenir ${e.nom}`} onPress={() => basculer(e.id)} style={{ width: 78, gap: 2, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
                <Icone nom="medaille" taille={28} couleur={oui ? couleurs.fonce : couleurs.doux} />
                <Texte taille={14} poids={oui ? 'demi' : 'normal'} couleur={oui ? couleurs.fonce : couleurs.doux}>{oui ? 'Retenu' : 'Retenir'}</Texte>
              </Pressable>
            </View>
          );
        }}
      />
    </Ecran>
  );
}
