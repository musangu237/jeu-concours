import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Attente, Bouton, Carte, Ecran, Texte } from '@/composants/base';
import { Calendrier } from '@/composants/calendrier';
import { Icone } from '@/composants/icone';
import { ChoixPresence, DetailsSuivi } from '@/composants/suivi';
import { couleurs } from '@/composants/theme';
import { elevesDe, joursDeClasse } from '@/domaine/cours';
import { jourLisible, plusJours } from '@/domaine/dates';
import { useNoter } from '@/etat/cours';
import { useCours } from '@/etat/donnees';

export default function Appel() {
  const { pret, acces, classe } = useCours();
  if (!pret) return <Ecran titre="Appel"><Attente /></Ecran>;
  if (!acces || !classe) return <Redirect href="/cours" />;
  return <Jour classe={classe} />;
}

function Jour({ classe }: { classe: string }) {
  const { cours, aujourdhui, noter, effacer } = useNoter();
  const [jour, setJour] = useState(aujourdhui);
  const [calendrier, setCalendrier] = useState(false);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const eleves = elevesDe(cours, classe);
  const notes = new Set(joursDeClasse(cours, classe));
  const reste = eleves.filter((e) => !cours.suivis[e.id]?.[jour]);
  const aller = (j: string) => { setJour(j); setOuvert(null); };
  const dernier = jour >= aujourdhui;

  return (
    <Ecran titre={`Appel en ${classe}`}>
      <Carte style={{ backgroundColor: couleurs.pale, borderColor: couleurs.turquoise }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Jour d'avant" onPress={() => aller(plusJours(jour, -1))} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icone nom="retour" /></Pressable>
          <View style={{ flex: 1 }}>
            <Texte poids="gras" centre>{jourLisible(jour)}</Texte>
            {jour === aujourdhui ? <Texte taille={15} centre>{"Aujourd'hui"}</Texte> : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Jour d'après" disabled={dernier} onPress={() => aller(plusJours(jour, 1))} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: dernier ? 0.25 : 1 }}><Icone nom="suite" /></Pressable>
        </View>
        <Bouton titre={calendrier ? 'Fermer le calendrier' : 'Choisir un autre jour'} icone="calendrier" genre="lien" petit onPress={() => setCalendrier(!calendrier)} />
        {calendrier ? (
          <Calendrier
            aujourdhui={aujourdhui} choisis={[jour]} marque={(j) => (notes.has(j) ? { fond: couleurs.turquoise, mot: 'déjà noté' } : null)}
            surJour={(j) => { aller(j); setCalendrier(false); }}
          />
        ) : null}
      </Carte>

      {reste.length ? (
        <Bouton
          titre={reste.length === eleves.length ? 'Tous présents' : `Les ${reste.length} autres sont présents`} icone="ok" genre="clair"
          onPress={() => noter(reste.map((e) => e.id), [jour], { presence: 'present' })}
        />
      ) : <Texte poids="demi" couleur={couleurs.fonce} centre>Tous les élèves sont notés.</Texte>}

      {eleves.map((e) => {
        const s = cours.suivis[e.id]?.[jour];
        return (
          <Carte key={`${e.id}-${jour}`}>
            <Texte taille={18} poids="demi">{e.nom}</Texte>
            <ChoixPresence valeur={s?.presence ?? null} pour={e.nom} surChoix={(presence) => noter([e.id], [jour], { presence })} />
            {s ? (
              <Bouton
                titre={ouvert === e.id ? 'Fermer' : s.assiduite || s.note !== null || s.remarque ? 'Voir assiduité, note, remarque' : 'Ajouter assiduité, note, remarque'}
                genre="lien" petit onPress={() => setOuvert(ouvert === e.id ? null : e.id)}
              />
            ) : null}
            {s && ouvert === e.id ? <DetailsSuivi suivi={s} changer={(x) => noter([e.id], [jour], x)} effacer={() => { setOuvert(null); effacer(e.id, [jour]); }} /> : null}
          </Carte>
        );
      })}
    </Ecran>
  );
}
