import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Attente, Bouton, Champ, Ecran, Erreur, Texte } from '@/composants/base';
import { ChampNumero } from '@/composants/champ-numero';
import { Icone } from '@/composants/icone';
import { LigneAttente, LigneEleve } from '@/composants/ligne-eleve';
import { useLiens } from '@/composants/liens';
import { couleurs } from '@/composants/theme';
import type { Numero } from '@/domaine/formulaire';
import { messageCarte } from '@/domaine/messages';
import { INDICATIF, versInternational } from '@/domaine/telephone';
import { afficherCode, pluriel, propre } from '@/domaine/texte';
import type { Enseignant } from '@/domaine/types';
import { useCharge, useMaintenant } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { garderEnseignant, lireEnseignant } from '@/etat/enseignant';

const charger = async () => ({ enseignant: (await lireEnseignant())?.enseignant ?? null });

export default function EspaceEnseignant() {
  const { donnees, recharger } = useCharge(charger);
  const [modifier, setModifier] = useState(false);
  if (!donnees) return <Ecran titre="Mes élèves"><Attente /></Ecran>;
  if (!donnees.enseignant || modifier)
    return <Presentation depart={donnees.enseignant} fini={() => { setModifier(false); recharger(); }} />;
  return <MesEleves enseignant={donnees.enseignant} modifier={() => setModifier(true)} />;
}

function Presentation({ depart, fini }: { depart: Enseignant | null; fini: () => void }) {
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

function MesEleves({ enseignant, modifier }: { enseignant: Enseignant; modifier: () => void }) {
  const { concours, decalage, eleves, attente } = useDonnees();
  const maintenant = useMaintenant(decalage);
  const { whatsapp } = useLiens();
  const recus = eleves.filter((e) => e.parEnseignant);
  const enRoute = attente.filter((d) => d.enseignant);
  const total = recus.length + enRoute.length;
  return (
    <Ecran titre="Mes élèves" pied={<Bouton titre="Inscrire un élève" icone="plus" onPress={() => router.push({ pathname: '/inscription', params: { par: 'enseignant' } })} />}>
      <View>
        <Texte poids="demi">{enseignant.nom}</Texte>
        <Texte couleur={couleurs.doux}>{enseignant.etablissement}</Texte>
        <Bouton titre="Modifier" genre="lien" petit style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} onPress={modifier} />
      </View>
      <Texte taille={20} poids="gras">{total ? pluriel(total, 'élève') : 'Aucun élève pour le moment'}</Texte>
      {enRoute.map((d) => <LigneAttente key={d.id} dossier={d} />)}
      {recus.map((e) => (
        <LigneEleve
          key={e.id} eleve={e} concours={concours} maintenant={maintenant} detail={`${e.nom} · ${e.classe} · ${afficherCode(e.code)}`}
          action={
            <Pressable
              accessibilityRole="button" accessibilityLabel={`Envoyer la carte de ${e.prenom} sur WhatsApp`}
              onPress={() => whatsapp(messageCarte(concours?.nom ?? 'Jeu Concours', e))}
              style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 48, backgroundColor: couleurs.pale }}>
              <Icone nom="whatsapp" taille={22} couleur={couleurs.fonce} />
              <Texte taille={16} poids="demi" couleur={couleurs.fonce}>Envoyer la carte</Texte>
            </Pressable>
          }
        />
      ))}
    </Ecran>
  );
}
