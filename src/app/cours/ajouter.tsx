import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Attente, Bouton, Champ, Ecran, Erreur, Texte, reculer } from '@/composants/base';
import { useDialogue } from '@/composants/dialogue';
import { elevesDe, lireNoms } from '@/domaine/cours';
import { normaliser, pluriel, propre } from '@/domaine/texte';
import { useCharge } from '@/etat/crochets';
import { fileCours, useCours } from '@/etat/donnees';
import { lireEnseignant } from '@/etat/enseignant';
import { uuid } from '@/plateforme/hasard';

const charger = async () => ({ ecole: (await lireEnseignant())?.enseignant.etablissement ?? '' });

export default function AjouterEleves() {
  const { pret, acces, classe } = useCours();
  const { donnees } = useCharge(charger);
  if (!donnees || !pret) return <Ecran titre="Ajouter des élèves"><Attente /></Ecran>;
  if (!acces || !classe) return <Redirect href="/cours" />;
  return <Liste classe={classe} ecole={donnees.ecole} />;
}

function Liste({ classe, ecole }: { classe: string; ecole: string }) {
  const { cours } = useCours();
  const demander = useDialogue();
  const [saisie, setSaisie] = useState('');
  const [etablissement, setEtablissement] = useState(ecole);
  const [souci, setSouci] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const noms = lireNoms(saisie);

  const ajouter = async () => {
    if (!propre(etablissement)) return setSouci("Écris l'établissement.");
    setSouci(null);
    const connus = new Set(elevesDe(cours, classe).map((e) => normaliser(e.nom)));
    const doubles: string[] = [];
    const nouveaux: string[] = [];
    for (const nom of noms) {
      (connus.has(normaliser(nom)) ? doubles : nouveaux).push(nom);
      connus.add(normaliser(nom));
    }
    const tous = doubles.length > 0 && (await demander({
      titre: 'Déjà dans la liste', texte: `${doubles.join(', ')}.\n\nAjoute-les seulement si ce sont d'autres élèves avec le même nom.`,
      oui: "Ce sont d'autres élèves", non: 'Ne pas les ajouter',
    }));
    const liste = tous ? [...nouveaux, ...doubles] : nouveaux;
    if (!liste.length) return;
    setOccupe(true);
    await fileCours.noter(liste.map((nom) => ({ type: 'eleve', eleve: { id: uuid(), nom, classe, etablissement: propre(etablissement), sexe: null, tuteur: '' } })));
    reculer();
  };

  return (
    <Ecran titre={`Ajouter en ${classe}`} pied={<><Erreur texte={souci} /><Bouton titre={noms.length ? `Ajouter ${pluriel(noms.length, 'élève')}` : 'Ajouter'} icone="ok" bloque={!noms.length} occupe={occupe} onPress={ajouter} /></>}>
      <Texte>{'Écris un élève par ligne : nom et prénom. Tu peux aussi coller une liste.'}</Texte>
      <Champ titre="Élèves" value={saisie} onChangeText={setSaisie} multiline autoCapitalize="words" autoCorrect={false} style={{ minHeight: 240 }} />
      <Champ titre="Établissement" value={etablissement} onChangeText={setEtablissement} autoCapitalize="words" maxLength={80} />
    </Ecran>
  );
}
