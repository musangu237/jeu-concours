import { useState } from 'react';
import { Attente, Avis, Bouton, Case, Champ, Ecran, Erreur, Texte, reculer } from '@/composants/base';
import { ChampNumero } from '@/composants/champ-numero';
import { useDialogue } from '@/composants/dialogue';
import type { Numero } from '@/domaine/formulaire';
import { ecrireDate, lireDate } from '@/domaine/dates';
import { INDICATIF, versInternational } from '@/domaine/telephone';
import { normaliser, propre } from '@/domaine/texte';
import { NIVEAUX, type ClasseConcours, type Concours, type Niveau, type Reglages } from '@/domaine/types';
import { useCharge } from '@/etat/crochets';
import { useDonnees } from '@/etat/donnees';
import { useAction } from '@/etat/organisateur';
import { service } from '@/services';

const charger = () => service.concours();

export default function PageReglages() {
  const { donnees, erreur } = useCharge(charger);
  if (!donnees) return <Ecran titre="Réglages">{erreur ? <Avis genre="erreur">{erreur}</Avis> : <Attente />}</Ecran>;
  return <Edition c={donnees} />;
}

const DATES = [
  { cle: 'finInscriptions', nom: 'Fin des inscriptions' },
  { cle: 'quizDebut', nom: 'Ouverture du quiz' },
  { cle: 'quizFin', nom: 'Fermeture du quiz' },
] as const;

function Edition({ c }: { c: Concours }) {
  const { actualiser, decalage } = useDonnees();
  const { occupe, lancer } = useAction();
  const demander = useDialogue();
  const [f, setF] = useState(() => ({
    nom: c.nom, lots: c.lots, prime: c.prime ? String(c.prime) : '', reglement: c.reglement, organisateurNom: c.organisateurNom, places: String(c.places),
    finInscriptions: c.finInscriptions ? ecrireDate(c.finInscriptions) : '',
    quizDebut: c.quizDebut ? ecrireDate(c.quizDebut) : '',
    quizFin: c.quizFin ? ecrireDate(c.quizFin) : '',
    inscriptionsOuvertes: c.inscriptionsOuvertes, resultatsPublies: c.resultatsPublies,
  }));
  const [numero, setNumero] = useState<Numero>({ indicatif: INDICATIF, numero: c.organisateurWhatsapp });
  const [classes, setClasses] = useState(() => Object.fromEntries(NIVEAUX.map((n) => [n.cle, c.classes.filter((x) => x.niveau === n.cle).map((x) => x.nom).join(', ')])) as Record<Niveau, string>);
  const [souci, setSouci] = useState<string | null>(null);
  const changer = (x: Partial<typeof f>) => setF((a) => ({ ...a, ...x }));

  const garder = async () => {
    setSouci(null);
    const dates = {} as Pick<Reglages, 'finInscriptions' | 'quizDebut' | 'quizFin'>;
    for (const { cle, nom } of DATES) {
      dates[cle] = f[cle].trim() ? lireDate(f[cle]) : null;
      if (f[cle].trim() && !dates[cle]) return setSouci(`${nom} : écris la date comme 24/12/2026 15:30.`);
    }
    if (dates.quizDebut && dates.quizFin && dates.quizFin <= dates.quizDebut) return setSouci("Le quiz doit fermer après son ouverture.");
    const whatsapp = numero.numero.trim() ? versInternational(numero.numero, numero.indicatif) : '';
    if (whatsapp === null) return setSouci('Vérifie le numéro WhatsApp.');
    const places = Number(f.places);
    if (!Number.isInteger(places) || places < 1 || places > 1000) return setSouci('Le nombre de places va de 1 à 1 000.');
    const prime = f.prime.trim() ? Number(f.prime.replace(/\s/g, '')) : null;
    if (prime !== null && !(Number.isInteger(prime) && prime > 0)) return setSouci('Écris la somme en chiffres, sans virgule.');
    if (!propre(f.nom)) return setSouci('Écris le nom du concours.');
    const liste: ClasseConcours[] = NIVEAUX.flatMap((n) => classes[n.cle].split(',').map(propre).filter(Boolean).map((nom) => ({ nom, niveau: n.cle })));
    if (!liste.length) return setSouci('Écris au moins une classe.');
    if (new Set(liste.map((x) => normaliser(x.nom))).size < liste.length) return setSouci('Une classe est écrite deux fois.');
    if (f.resultatsPublies && !c.resultatsPublies && !(await demander({ titre: 'Publier les résultats ?', texte: 'Chaque élève verra son score et son rang. Le classement sera visible par tous.', oui: 'Publier' }))) return;
    const r: Reglages = {
      nom: propre(f.nom), lots: f.lots.trim(), prime, reglement: f.reglement.trim(), organisateurNom: propre(f.organisateurNom), organisateurWhatsapp: whatsapp,
      ...dates, places, classes: liste, inscriptionsOuvertes: f.inscriptionsOuvertes, resultatsPublies: f.resultatsPublies,
    };
    if (await lancer('garder', () => service.modifierReglages(r))) {
      await actualiser();
      reculer();
    }
  };

  return (
    <Ecran titre="Réglages" pied={<><Erreur texte={souci} /><Bouton titre="Enregistrer" icone="ok" occupe={occupe === 'garder'} onPress={garder} /></>}>
      <Champ titre="Nom du concours" value={f.nom} onChangeText={(nom) => changer({ nom })} maxLength={80} />
      <Case titre="Inscriptions ouvertes" valeur={f.inscriptionsOuvertes} surChange={(inscriptionsOuvertes) => changer({ inscriptionsOuvertes })} />
      <Case titre="Résultats publiés" valeur={f.resultatsPublies} surChange={(resultatsPublies) => changer({ resultatsPublies })} />
      <Champ titre="Nombre de places (1 000 au maximum)" value={f.places} onChangeText={(places) => changer({ places })} keyboardType="number-pad" maxLength={4} />
      <Texte>Dates : jour/mois/année heure:minutes, heure du Cameroun. Vide : pas de date.</Texte>
      {DATES.map((d) => <Champ key={d.cle} titre={d.nom} value={f[d.cle]} onChangeText={(t) => changer({ [d.cle]: t })} placeholder="24/12/2026 15:30" autoCorrect={false} />)}
      <Bouton titre="Ouvrir le quiz maintenant" icone="chrono" genre="clair" petit onPress={() => changer({ quizDebut: ecrireDate(new Date(Date.now() + decalage).toISOString()) })} />
      <Texte poids="demi">Classes, séparées par des virgules</Texte>
      {NIVEAUX.map((n) => <Champ key={n.cle} titre={n.nom} value={classes[n.cle]} onChangeText={(t) => setClasses((a) => ({ ...a, [n.cle]: t }))} autoCorrect={false} />)}
      <Champ titre="Lots" value={f.lots} onChangeText={(lots) => changer({ lots })} multiline />
      <Champ titre="Somme à gagner, en FCFA (vide : pas encore décidée)" value={f.prime} onChangeText={(prime) => changer({ prime })} keyboardType="number-pad" maxLength={11} />
      <Champ titre="Règlement" value={f.reglement} onChangeText={(reglement) => changer({ reglement })} multiline style={{ minHeight: 220 }} />
      <Champ titre="Nom de l'organisateur" value={f.organisateurNom} onChangeText={(organisateurNom) => changer({ organisateurNom })} maxLength={80} />
      <ChampNumero titre="WhatsApp de l'organisateur" valeur={numero} surChange={setNumero} />
    </Ecran>
  );
}
