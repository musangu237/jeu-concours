import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Attente, Bouton, Carte, Ecran, Texte } from '@/composants/base';
import { JoursDuCours } from '@/composants/calendrier';
import { Icone } from '@/composants/icone';
import { ChoixPresence, DetailsSuivi } from '@/composants/suivi';
import { couleurs } from '@/composants/theme';
import { elevesDe, joursNotes } from '@/domaine/cours';
import { jourLisible } from '@/domaine/dates';
import { useCours, useNoter } from '@/etat/enseignant';

export default function Appel() {
  const { classe } = useLocalSearchParams<{ classe: string }>();
  const { pret } = useCours();
  if (!pret) return <Ecran titre="Appel"><Attente /></Ecran>;
  return <Jour classe={classe} />;
}

function Jour({ classe }: { classe: string }) {
  const { cours, jours, noter, effacer } = useNoter(classe);
  const [choisi, setChoisi] = useState<string | null>(null);
  const [calendrier, setCalendrier] = useState(false);
  const [ouvert, setOuvert] = useState<string | null>(null);
  if (!jours.length) return <Redirect href="/" />;
  const jour = choisi && jours.includes(choisi) ? choisi : jours[jours.length - 1];
  const rang = jours.indexOf(jour);
  const eleves = elevesDe(cours, classe);
  const notes = new Set(joursNotes(cours, classe));
  const reste = eleves.filter((e) => !cours.suivis[e.id]?.[jour]);
  const aller = (j: string) => { setChoisi(j); setOuvert(null); };
  const fleche = (nom: string, icone: 'retour' | 'suite', cible: string | undefined) => (
    <Pressable accessibilityRole="button" accessibilityLabel={nom} disabled={!cible} onPress={() => aller(cible!)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: cible ? 1 : 0.25 }}><Icone nom={icone} /></Pressable>
  );

  return (
    <Ecran titre={`Appel · ${classe}`}>
      <Carte style={{ backgroundColor: couleurs.pale, borderColor: couleurs.turquoise }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {fleche('Jour précédent', 'retour', jours[rang - 1])}
          <Pressable accessibilityRole="button" accessibilityLabel="Choisir le jour" onPress={() => setCalendrier(!calendrier)} style={{ flex: 1, minHeight: 48, justifyContent: 'center' }}>
            <Texte poids="gras" centre>{jourLisible(jour)}</Texte>
          </Pressable>
          {fleche('Jour suivant', 'suite', jours[rang + 1])}
        </View>
        {calendrier ? (
          <JoursDuCours jours={jours} choisis={[jour]} marque={(j) => (notes.has(j) ? { fond: couleurs.turquoise, mot: 'appel fait' } : null)} surJour={(j) => { aller(j); setCalendrier(false); }} />
        ) : null}
      </Carte>
      {reste.length ? (
        <Bouton titre={reste.length === eleves.length ? 'Tous présents' : `Marquer les ${reste.length} restants présents`} icone="ok" genre="clair" petit onPress={() => noter(reste.map((e) => e.id), [jour], { presence: 'present' })} />
      ) : null}
      {eleves.map((e) => {
        const s = cours.suivis[e.id]?.[jour];
        return (
          <Carte key={`${e.id}-${jour}`}>
            <Texte taille={18} poids="demi">{e.nom}</Texte>
            <ChoixPresence valeur={s?.presence ?? null} pour={e.nom} surChoix={(presence) => noter([e.id], [jour], { presence })} />
            {s ? <Bouton titre={ouvert === e.id ? 'Fermer' : 'Assiduité, note, remarque'} genre="lien" petit onPress={() => setOuvert(ouvert === e.id ? null : e.id)} /> : null}
            {s && ouvert === e.id ? <DetailsSuivi suivi={s} changer={(x) => noter([e.id], [jour], x)} effacer={() => { setOuvert(null); effacer(e.id, jour); }} /> : null}
          </Carte>
        );
      })}
    </Ecran>
  );
}
