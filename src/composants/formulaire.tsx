import type { Element } from '@/domaine/types';
import { TOUT, type Erreurs, type Formulaire } from '@/domaine/formulaire';
import { CLASSES } from '@/domaine/classes';
import { useDonnees } from '@/etat/donnees';
import { View } from 'react-native';
import { Case, Champ, Erreur, Puces, Texte } from './base';
import { ChampNumero } from './champ-numero';
import { ChampPhoto, type TypePhoto } from './champ-photo';

type Props = {
  valeur: Formulaire;
  changer: (x: Partial<Formulaire>) => void;
  erreurs: Erreurs;
  avantChoix: (type: TypePhoto) => Promise<void> | void;
  elements?: Element[];
  avecAccord?: boolean;
};

/** Les champs de l'inscription. Une correction n'en montre qu'une partie. */
export function ChampsDossier({ valeur: f, changer, erreurs, avantChoix, elements = TOUT, avecAccord = true }: Props) {
  const { concours } = useDonnees();
  const classes = concours?.classes ?? CLASSES;
  const voir = (e: Element) => elements.includes(e);
  return (
    <>
      {voir('photo') ? <ChampPhoto type="photo" titre="Photo de l'élève" aide="Le visage de face, bien éclairé." uri={f.photo} erreur={erreurs.photo} avantChoix={avantChoix} surPhoto={changer} /> : null}
      {voir('bulletin') ? <ChampPhoto type="bulletin" titre="Bulletin du premier trimestre" aide="Toute la page, bien nette et lisible." uri={f.bulletin} erreur={erreurs.bulletin} avantChoix={avantChoix} surPhoto={changer} /> : null}
      {voir('nom') ? (
        <>
          <Champ titre="Nom" value={f.nom} onChangeText={(nom) => changer({ nom })} erreur={erreurs.nom} autoCapitalize="words" autoCorrect={false} maxLength={80} />
          <Champ titre="Prénom" value={f.prenom} onChangeText={(prenom) => changer({ prenom })} erreur={erreurs.prenom} autoCapitalize="words" autoCorrect={false} maxLength={80} />
        </>
      ) : null}
      {voir('ecole') ? (
        <>
          <Champ titre="Établissement" value={f.etablissement} onChangeText={(etablissement) => changer({ etablissement })} erreur={erreurs.etablissement} autoCapitalize="words" autoCorrect={false} maxLength={80} />
          <View style={{ gap: 8 }}>
            <Texte poids="demi">Classe</Texte>
            <Puces choix={classes.map((c) => ({ cle: c.nom, nom: c.nom }))} valeur={f.classe || null} surChoix={(classe) => changer({ classe })} />
            <Erreur texte={erreurs.classe} />
          </View>
        </>
      ) : null}
      {voir('numeros') ? (
        <>
          <ChampNumero titre="Numéro WhatsApp" valeur={f.whatsapp} surChange={(whatsapp) => changer({ whatsapp })} erreur={erreurs.whatsapp} />
          <ChampNumero titre="Numéro de téléphone" valeur={f.telephone} surChange={(telephone) => changer({ telephone })} erreur={erreurs.telephone} meme={() => changer({ telephone: f.whatsapp })} />
          <ChampNumero titre="Numéro du tuteur" valeur={f.tuteur} surChange={(tuteur) => changer({ tuteur })} erreur={erreurs.tuteur} meme={() => changer({ tuteur: f.whatsapp })} />
        </>
      ) : null}
      {avecAccord ? <Case titre="Le tuteur est d'accord" valeur={f.accord} surChange={(accord) => changer({ accord })} erreur={erreurs.accord} /> : null}
    </>
  );
}
