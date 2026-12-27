import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Attente, Bouton, Case, Ecran, Texte, reculer } from '@/composants/base';
import { ChampDate } from '@/composants/calendrier';
import { useDialogue } from '@/composants/dialogue';
import { CLASSES, elevesDe, verifierPeriode, type Cours } from '@/domaine/cours';
import { aujourdhui, file, useCours } from '@/etat/enseignant';

/** Dates de début et de fin des cours, pour une ou plusieurs classes. */
export default function Dates() {
  const { classe } = useLocalSearchParams<{ classe?: string }>();
  const { pret, cours } = useCours();
  if (!pret) return <Ecran titre="Dates des cours"><Attente /></Ecran>;
  return <Edition classe={classe ?? null} cours={cours} />;
}

function Edition({ classe, cours }: { classe: string | null; cours: Cours }) {
  const demander = useDialogue();
  const [classes, setClasses] = useState<string[]>(classe ? [classe] : []);
  const [periode, setPeriode] = useState((classe && cours.periodes[classe]) || { debut: '', fin: '' });
  const [libres] = useState(() => CLASSES.filter((c) => !cours.periodes[c]));
  const [touche, setTouche] = useState(false);
  const souci = verifierPeriode(periode);

  const garder = async () => {
    setTouche(true);
    if (souci || !classes.length) return;
    await file.noter(classes.map((c) => ({ type: 'periode', classe: c, periode })));
    if (!classe && classes.length === 1) router.replace({ pathname: '/classe/[classe]', params: { classe: classes[0] } });
    else reculer();
  };
  const retirer = async () => {
    if (!(await demander({ titre: `Retirer la classe ${classe} ?`, oui: 'Retirer', danger: true }))) return;
    router.dismissAll();
    await file.noter([{ type: 'periode', classe: classe!, periode: null }]);
  };

  return (
    <Ecran titre={classe ? `Dates des cours · ${classe}` : 'Ajouter une classe'} pied={<Bouton titre="Enregistrer" icone="ok" bloque={!classes.length} onPress={garder} />}>
      {classe ? null : (
        <View style={{ gap: 4 }}>
          <Texte poids="demi">Classes</Texte>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {libres.map((c) => (
              <View key={c} style={{ width: '33%' }}>
                <Case titre={c} valeur={classes.includes(c)} surChange={(v) => setClasses(v ? [...classes, c] : classes.filter((x) => x !== c))} />
              </View>
            ))}
          </View>
        </View>
      )}
      <ChampDate titre="Début des cours" valeur={periode.debut} depart={aujourdhui()} surChoix={(debut) => setPeriode({ ...periode, debut })} />
      <ChampDate titre="Fin des cours" valeur={periode.fin} depart={periode.debut || aujourdhui()} surChoix={(fin) => setPeriode({ ...periode, fin })} erreur={touche || (periode.debut && periode.fin) ? souci : null} />
      {classe && !elevesDe(cours, classe).length ? <Bouton titre="Retirer cette classe" icone="poubelle" genre="danger" petit onPress={retirer} /> : null}
    </Ecran>
  );
}
