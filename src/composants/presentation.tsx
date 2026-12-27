import { useState } from 'react';
import type { Numero } from '@/domaine/formulaire';
import { INDICATIF, versInternational } from '@/domaine/telephone';
import { propre } from '@/domaine/texte';
import type { Enseignant } from '@/domaine/types';
import { garderEnseignant } from '@/etat/enseignant';
import { Bouton, Champ, Ecran, Erreur, Texte } from './base';
import { ChampNumero } from './champ-numero';

/** L'enseignant se présente une seule fois, pour les inscriptions et pour les cours. */
export function Presentation({ depart, fini }: { depart: Enseignant | null; fini: () => void }) {
  const [nom, setNom] = useState(depart?.nom ?? '');
  const [etablissement, setEtablissement] = useState(depart?.etablissement ?? '');
  const [numero, setNumero] = useState<Numero>({ indicatif: INDICATIF, numero: depart?.whatsapp ?? '' });
  const [souci, setSouci] = useState<string | null>(null);

  const garder = async () => {
    const whatsapp = versInternational(numero.numero, numero.indicatif);
    if (!propre(nom) || !propre(etablissement)) return setSouci('Écris ton nom et ton établissement.');
    if (!whatsapp) return setSouci('Vérifie le numéro WhatsApp : 9 chiffres.');
    await garderEnseignant({ nom: propre(nom), etablissement: propre(etablissement), whatsapp });
    fini();
  };

  return (
    <Ecran titre="Enseignant">
      <Texte>{depart ? 'Tes informations' : "Une seule fois : qui es-tu ? Ce téléphone s'en souviendra."}</Texte>
      <Champ titre="Ton nom" value={nom} onChangeText={setNom} autoCapitalize="words" maxLength={80} />
      <Champ titre="Ton établissement" value={etablissement} onChangeText={setEtablissement} autoCapitalize="words" maxLength={80} />
      <ChampNumero titre="Ton numéro WhatsApp" valeur={numero} surChange={setNumero} />
      <Erreur texte={souci} />
      <Bouton titre="Continuer" icone="ok" onPress={garder} />
    </Ecran>
  );
}
