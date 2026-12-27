import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Attente, Avis, Bouton, Champ, Ecran, Texte, Titre } from '@/composants/base';
import { Ligne, MentionTest } from '@/composants/listes';
import { Logo } from '@/composants/logo';
import { couleurs } from '@/composants/theme';
import { classesDe, elevesDe } from '@/domaine/cours';
import { phrasePeriode } from '@/domaine/phrases';
import { pluriel, propre } from '@/domaine/texte';
import { file, garderNom, useCours, useNom } from '@/etat/enseignant';

export default function Accueil() {
  const { pret, cours, aEnvoyer, refus } = useCours();
  const nom = useNom();
  const [modifier, setModifier] = useState(false);
  useFocusEffect(useCallback(() => void file.synchroniser(), []));
  if (!pret || nom === undefined) return <Ecran><Attente /></Ecran>;
  if (!nom || modifier) return <Nom depart={nom ?? ''} fini={() => setModifier(false)} />;
  const classes = classesDe(cours);
  return (
    <Ecran pied={<Bouton titre="Ajouter une classe" icone="plus" onPress={() => router.push('/dates')} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 8 }}>
        <Logo taille={60} />
        <View style={{ flex: 1 }}>
          <Titre>Remise à niveau</Titre>
          <Pressable accessibilityRole="button" accessibilityLabel="Modifier mon nom" onPress={() => setModifier(true)} hitSlop={10}>
            <Texte couleur={couleurs.doux}>{nom}</Texte>
          </Pressable>
        </View>
      </View>
      {aEnvoyer ? <Avis>Données en attente de réseau. Elles seront envoyées automatiquement.</Avis> : null}
      {refus ? <Pressable accessibilityRole="button" onPress={file.oublierRefus}><Avis genre="erreur">{`Une modification a été refusée. ${refus}`}</Avis></Pressable> : null}
      {classes.length ? null : <Texte couleur={couleurs.doux}>Ajoutez votre première classe.</Texte>}
      {classes.map((c) => (
        <Ligne
          key={c} titre={c} detail={`${phrasePeriode(cours.periodes[c])}\n${pluriel(elevesDe(cours, c).length, 'élève')}`}
          surToucher={() => router.push({ pathname: '/classe/[classe]', params: { classe: c } })}
        />
      ))}
      <MentionTest />
    </Ecran>
  );
}

function Nom({ depart, fini }: { depart: string; fini: () => void }) {
  const [nom, setNom] = useState(depart);
  const garder = async () => {
    await garderNom(propre(nom));
    fini();
  };
  return (
    <Ecran>
      <View style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
        <Logo />
        <Titre centre>Remise à niveau</Titre>
      </View>
      <Champ titre="Votre nom" value={nom} onChangeText={setNom} autoCapitalize="words" autoCorrect={false} maxLength={80} />
      <Bouton titre="Continuer" bloque={!propre(nom)} onPress={garder} />
    </Ecran>
  );
}
