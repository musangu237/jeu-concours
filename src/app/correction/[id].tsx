import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Avis, Bouton, Ecran, Erreur } from '@/composants/base';
import { ChampsDossier } from '@/composants/formulaire';
import { controler, formulaireVide, type Erreurs, type Formulaire } from '@/domaine/formulaire';
import type { EleveVue } from '@/domaine/types';
import { messageDe } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { service } from '@/services';

export default function Correction() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { eleves } = useDonnees();
  const e = eleves.find((x) => x.id === id);
  if (!e || e.statut !== 'a_corriger') return <Redirect href="/" />;
  return <Corriger eleve={e} />;
}

function Corriger({ eleve: e }: { eleve: EleveVue }) {
  const { actualiser } = useDonnees();
  // Les numéros restent vides : ce téléphone est peut-être partagé.
  const [f, setF] = useState<Formulaire>(() => formulaireVide({ nom: e.nom, prenom: e.prenom, etablissement: e.etablissement, classe: e.classe }));
  const [erreurs, setErreurs] = useState<Erreurs>({});
  const [souci, setSouci] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);

  const envoyer = async () => {
    const r = controler(f, e.aCorriger, false);
    setErreurs(r.erreurs);
    setSouci(null);
    if (Object.keys(r.erreurs).length) return;
    setOccupe(true);
    try {
      await service.corriger(e.id, {
        ...r.identite,
        ...(e.aCorriger.includes('photo') ? { photo: f.photo!, vignette: f.vignette! } : {}),
        ...(e.aCorriger.includes('bulletin') ? { bulletin: f.bulletin! } : {}),
      });
      await actualiser();
      router.dismissTo({ pathname: '/dossier/[id]', params: { id: e.id } });
    } catch (x) {
      setSouci(messageDe(x));
      setOccupe(false);
    }
  };

  return (
    <Ecran titre={`Corriger : ${e.prenom}`}>
      <Avis genre="erreur">{e.motif}</Avis>
      <ChampsDossier valeur={f} changer={(x) => setF((a) => ({ ...a, ...x }))} erreurs={erreurs} avantChoix={() => undefined} elements={e.aCorriger} avecAccord={false} />
      <Erreur texte={souci} />
      <Bouton titre="Envoyer la correction" icone="ok" occupe={occupe} onPress={envoyer} />
    </Ecran>
  );
}
