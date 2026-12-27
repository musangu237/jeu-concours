import { useState } from 'react';
import { View } from 'react-native';
import { Attente, Avis, Bouton, Champ, Ecran, Erreur, Puces, Texte, reculer } from '@/composants/base';
import { ChampNumero } from '@/composants/champ-numero';
import { CLASSES, lireNote, type Premier } from '@/domaine/cours';
import { INDICATIF, versInternational, type Numero } from '@/domaine/telephone';
import { propre } from '@/domaine/texte';
import { useAction, useDonnees } from '@/etat/admin';
import { service } from '@/services/admin';

const LYCEE = CLASSES.slice(-3);

export default function PagePremier() {
  const { donnees, erreur } = useDonnees();
  if (!donnees) return <Ecran titre="Premier du lycée">{erreur ? <Avis genre="erreur">{erreur}</Avis> : <Attente />}</Ecran>;
  return <Edition p={donnees.premier} />;
}

function Edition({ p }: { p: Premier | null }) {
  const { occupe, lancer } = useAction();
  const [f, setF] = useState({
    nom: p?.nom ?? '', classe: p?.classe ?? '', etablissement: p?.etablissement ?? '',
    moyenne: p?.moyenne == null ? '' : String(p.moyenne).replace('.', ','), prime: p?.prime ? String(p.prime) : '',
  });
  const [telephone, setTelephone] = useState<Numero>({ indicatif: INDICATIF, numero: p?.telephone ?? '' });
  const [tuteur, setTuteur] = useState<Numero>({ indicatif: INDICATIF, numero: p?.tuteur ?? '' });
  const [souci, setSouci] = useState<string | null>(null);
  const changer = (x: Partial<typeof f>) => setF((a) => ({ ...a, ...x }));

  const garder = async () => {
    const numero = (n: Numero) => (n.numero.trim() ? versInternational(n.numero, n.indicatif) : '');
    const [tel, tut] = [numero(telephone), numero(tuteur)];
    const moyenne = lireNote(f.moyenne);
    const prime = f.prime.trim() ? Number(f.prime.replace(/\s/g, '')) : null;
    if (!propre(f.nom)) return setSouci('Écrivez le nom et le prénom.');
    if (moyenne === undefined) return setSouci('La moyenne va de 0 à 20.');
    if (tel === null || tut === null) return setSouci('Un numéro de téléphone doit avoir 9 chiffres.');
    if (prime !== null && !(Number.isInteger(prime) && prime > 0)) return setSouci('Écrivez la somme en chiffres.');
    setSouci(null);
    const premier: Premier = { nom: propre(f.nom), classe: f.classe, etablissement: propre(f.etablissement), moyenne, telephone: tel, tuteur: tut, prime };
    if (await lancer('garder', () => service.enregistrerPremier(premier))) reculer();
  };

  return (
    <Ecran titre="Premier du lycée" pied={<><Erreur texte={souci} /><Bouton titre="Enregistrer" icone="ok" occupe={occupe === 'garder'} onPress={garder} /></>}>
      <Champ titre="Nom et prénom" value={f.nom} onChangeText={(nom) => changer({ nom })} autoCapitalize="words" autoCorrect={false} maxLength={80} />
      <View style={{ gap: 8 }}>
        <Texte poids="demi">Classe</Texte>
        <Puces choix={LYCEE.map((c) => ({ cle: c, nom: c }))} valeur={f.classe} surChoix={(classe) => changer({ classe })} />
      </View>
      <Champ titre="Lycée" value={f.etablissement} onChangeText={(etablissement) => changer({ etablissement })} autoCapitalize="words" maxLength={80} />
      <Champ titre="Moyenne sur 20" value={f.moyenne} onChangeText={(moyenne) => changer({ moyenne })} keyboardType="decimal-pad" maxLength={5} />
      <ChampNumero titre="Téléphone" valeur={telephone} surChange={setTelephone} />
      <ChampNumero titre="Téléphone du tuteur" valeur={tuteur} surChange={setTuteur} />
      <Champ titre="Prime (FCFA)" value={f.prime} onChangeText={(prime) => changer({ prime })} keyboardType="number-pad" maxLength={11} />
    </Ecran>
  );
}
