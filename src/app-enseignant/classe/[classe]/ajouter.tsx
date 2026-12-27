import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Attente, Bouton, Champ, Ecran, reculer } from '@/composants/base';
import { useDialogue } from '@/composants/dialogue';
import { elevesDe, lireNoms } from '@/domaine/cours';
import { normaliser, pluriel } from '@/domaine/texte';
import { file, useCours } from '@/etat/enseignant';
import { uuid } from '@/plateforme/hasard';

export default function AjouterEleves() {
  const { classe } = useLocalSearchParams<{ classe: string }>();
  const { pret, cours } = useCours();
  const demander = useDialogue();
  const [saisie, setSaisie] = useState('');
  const [occupe, setOccupe] = useState(false);
  if (!pret) return <Ecran titre="Ajouter des élèves"><Attente /></Ecran>;
  if (!cours.periodes[classe]) return <Redirect href="/" />;
  const noms = lireNoms(saisie);

  const ajouter = async () => {
    const connus = new Set(elevesDe(cours, classe).map((e) => normaliser(e.nom)));
    const doubles: string[] = [];
    const nouveaux: string[] = [];
    for (const nom of noms) {
      (connus.has(normaliser(nom)) ? doubles : nouveaux).push(nom);
      connus.add(normaliser(nom));
    }
    const tous = doubles.length > 0 && (await demander({ titre: 'Déjà dans la liste', texte: doubles.join('\n'), oui: 'Ajouter quand même', non: 'Ne pas ajouter' }));
    const liste = tous ? [...nouveaux, ...doubles] : nouveaux;
    if (!liste.length) return;
    setOccupe(true);
    await file.noter(liste.map((nom) => ({ type: 'eleve', eleve: { id: uuid(), nom, classe, etablissement: '', sexe: null, tuteur: '' } })));
    reculer();
  };

  return (
    <Ecran titre={`Ajouter des élèves · ${classe}`} pied={<Bouton titre={noms.length ? `Ajouter ${pluriel(noms.length, 'élève')}` : 'Ajouter'} icone="ok" bloque={!noms.length} occupe={occupe} onPress={ajouter} />}>
      <Champ titre="Nom et prénom, un élève par ligne" value={saisie} onChangeText={setSaisie} multiline autoFocus autoCapitalize="words" autoCorrect={false} style={{ minHeight: 280 }} />
    </Ecran>
  );
}
