import { router } from 'expo-router';
import { useState } from 'react';
import { Avis, Bouton, Ecran, Erreur, Saisie, Texte } from '@/composants/base';
import { afficherCode, lireCode } from '@/domaine/texte';
import { messageDe } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { service } from '@/services';

export default function Code() {
  const { actualiser } = useDonnees();
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const code = lireCode(saisie);

  const chercher = async () => {
    setOccupe(true);
    setErreur(null);
    try {
      const e = await service.retrouver(code);
      await actualiser();
      router.replace({ pathname: '/dossier/[id]', params: { id: e.id } });
    } catch (x) {
      setErreur(messageDe(x));
    } finally {
      setOccupe(false);
    }
  };

  return (
    <Ecran titre="J'ai déjà un code">
      <Texte>Écris les 8 chiffres de la carte de candidat.</Texte>
      <Saisie
        accessibilityLabel="Code à 8 chiffres" value={code.length > 4 ? afficherCode(code) : code} onChangeText={setSaisie}
        keyboardType="number-pad" autoFocus maxLength={9} placeholder="0000 0000"
        style={{ fontSize: 32, minHeight: 76, textAlign: 'center' }}
      />
      <Erreur texte={erreur} />
      <Bouton titre="Retrouver" icone="chercher" bloque={code.length < 8} occupe={occupe} onPress={chercher} />
      {service.demonstration ? <Avis>Démonstration : essaie le code {afficherCode(service.demonstration.code)}.</Avis> : null}
    </Ecran>
  );
}
