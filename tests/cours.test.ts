/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appliquer, coursVide, joursNotes, joursOuverts, lignes, lireNoms, lireNote, resumer, verifierPeriode, type Changement, type Cours, type Eleve, type Suivi } from '@/domaine/cours';
import { csvEleves, csvJours } from '@/domaine/csv';
import { jourDe, jourLisible, plusJours, plusMois, semaines } from '@/domaine/dates';
import { versInternational } from '@/domaine/telephone';
import { sommeLisible } from '@/domaine/texte';
import { FileCours } from '@/etat/file-cours';
import { ErreurService } from '@/services/contrat';
import { AdminDemo } from '@/services/demo/admin';
import { EnseignantDemo } from '@/services/demo/enseignant';

const eleve = (n: number, plus: Partial<Eleve> = {}): Eleve => ({ id: `e${n}`, nom: `Essai ${n}`, classe: '1re', etablissement: '', sexe: null, tuteur: '', ...plus });
const suivi = (plus: Partial<Suivi> = {}): Suivi => ({ presence: 'present', assiduite: null, note: null, remarque: '', par: 'M. Essai', ...plus });
const PERIODE = { debut: '2026-12-21', fin: '2027-01-08' };
type SansId<T> = T extends unknown ? Omit<T, 'id'> : never;
const faire = (c: Cours, ...xs: SansId<Changement>[]) => xs.reduce<Cours>((a, x) => appliquer(a, { ...x, id: 'x' } as Changement), c);
const depart = () => faire(coursVide(), { type: 'periode', classe: '1re', periode: PERIODE }, { type: 'eleve', eleve: eleve(1) }, { type: 'eleve', eleve: eleve(2) });

function monde() {
  const donnees = new Map<string, string>();
  const etat = { enLigne: true, heure: Date.parse('2026-12-26T10:00:00Z'), n: 0 };
  const outils = {
    lire: async (c: string) => donnees.get(c) ?? null,
    ecrire: async (c: string, v: string) => void donnees.set(c, v),
    maintenant: () => etat.heure,
    enLigne: async () => etat.enLigne,
    uuid: () => `uuid-${++etat.n}`,
  };
  const service = new EnseignantDemo(outils);
  return { etat, outils, service, file: () => new FileCours({ ...outils, service }) };
}

test('jours : heure du Cameroun, fin de mois, semaines du lundi au dimanche', () => {
  assert.equal(jourDe(Date.parse('2026-12-26T23:30:00Z')), '2026-12-27');
  assert.equal(plusJours('2027-01-01', -1), '2026-12-31');
  assert.equal(plusMois('2026-12', 1), '2027-01');
  assert.equal(jourLisible('2026-12-21'), 'Lundi 21 décembre 2026');
  assert.equal(semaines('2026-12').flat().filter(Boolean).length, 31);
});

test('seuls les jours du début jusqu’à aujourd’hui sont proposés', () => {
  assert.deepEqual(joursOuverts(PERIODE, '2026-12-23'), ['2026-12-21', '2026-12-22', '2026-12-23']);
  assert.deepEqual(joursOuverts(PERIODE, '2026-12-20'), []);
  assert.equal(joursOuverts(PERIODE, '2027-03-01').at(-1), '2027-01-08');
  assert.match(verifierPeriode({ debut: '2026-12-21', fin: '2026-12-20' })!, /fin/);
  assert.equal(verifierPeriode({ debut: '2026-12-21', fin: '2026-12-21' }), null);
});

test('saisie : liste collée, note, numéro, somme', () => {
  assert.deepEqual(lireNoms('1. Essai  Un\r\n2) Essai Deux\n\n- Essai Trois'), ['Essai Un', 'Essai Deux', 'Essai Trois']);
  assert.equal(lireNote('14,5'), 14.5);
  assert.equal(lireNote(''), null);
  assert.equal(lireNote('21'), undefined);
  assert.equal(versInternational('6 99 00 11 22'), '+237699001122');
  assert.equal(versInternational('699'), null);
  assert.equal(sommeLisible(1250000), '1\u00a0250\u00a0000\u00a0FCFA');
});

test('totaux : un oubli n’est pas une absence ; un jour hors des dates ne compte plus', () => {
  const s = (eleveId: string, jour: string, x: Suivi) => ({ type: 'suivi' as const, eleveId, jour, suivi: x });
  let c = faire(depart(), s('e1', '2026-12-21', suivi({ assiduite: 'tres_bien', note: 12 })), s('e1', '2026-12-22', suivi({ presence: 'retard', note: 15 })),
    s('e1', '2026-12-23', suivi({ presence: 'absent' })), s('e2', '2026-12-21', suivi({ note: 18, remarque: '=1+1' })));
  assert.deepEqual(resumer(c, eleve(1)), { jours: 3, presents: 1, retards: 1, absents: 1, nonNotes: 0, taux: 67, assiduite: 3, moyenne: 13.5 });
  assert.deepEqual([resumer(c, eleve(2)).nonNotes, resumer(c, eleve(2)).absents], [2, 0]);
  assert.deepEqual(lignes(c, 'presence').map((l) => l.eleve.id), ['e1', 'e2']);
  assert.deepEqual(lignes(c, 'note').map((l) => l.eleve.id), ['e2', 'e1']);
  assert.deepEqual(lignes(c, 'assiduite').map((l) => l.eleve.id), ['e1', 'e2']);
  assert.match(csvEleves(c, ['e1']), /Essai 1;1re;;;;3;1;1;1;0;67;3;13,5;Oui\r\n/);
  assert.match(csvJours(c), /21\/12\/2026;Essai 2;1re;Présent;;18;'=1\+1;M\. Essai/);
  c = faire(c, { type: 'periode', classe: '1re', periode: { ...PERIODE, debut: '2026-12-22' } });
  assert.deepEqual(joursNotes(c, '1re'), ['2026-12-22', '2026-12-23']);
  assert.equal(resumer(c, eleve(2)).presents, 0);
});

test('la base refuse un jour hors des dates, une note fausse, une classe sans dates ; le reste passe', async () => {
  const m = monde();
  const n = (id: string, jour: string, x: Suivi): Changement => ({ id, type: 'suivi', eleveId: 'e1', jour, suivi: x });
  const { refus } = await m.service.enregistrer([
    { id: 'a', type: 'eleve', eleve: eleve(1) },
    { id: 'b', type: 'periode', classe: '1re', periode: PERIODE },
    { id: 'c', type: 'eleve', eleve: eleve(1) },
    n('d', '2026-12-20', suivi()), n('e', '2026-12-27', suivi()), n('f', '2026-12-24', suivi({ note: 25 })), n('g', '2026-12-24', suivi({ note: 11 })),
    { id: 'h', type: 'periode', classe: '1re', periode: null },
  ]);
  assert.deepEqual(refus.map((r) => r.id), ['a', 'd', 'e', 'f', 'h']);
  assert.equal((await m.service.cours()).suivis.e1['2026-12-24'].note, 11);
});

test('sans réseau : gardé après une fermeture, envoyé ensuite, le travail d’un collègue reste', async () => {
  const m = monde();
  const f = m.file();
  m.etat.enLigne = false;
  await f.noter([{ type: 'periode', classe: '1re', periode: PERIODE }, { type: 'eleve', eleve: eleve(1) }]);
  await f.noter([{ type: 'suivi', eleveId: 'e1', jour: '2026-12-24', suivi: suivi() }]);
  await f.noter([{ type: 'suivi', eleveId: 'e1', jour: '2026-12-24', suivi: suivi({ presence: 'absent' }) }]);
  // Des dates corrigées après coup partent quand même avant les élèves.
  await f.noter([{ type: 'periode', classe: '1re', periode: { ...PERIODE, fin: '2027-01-15' } }]);
  assert.equal(f.lire().aEnvoyer, 3);
  const g = m.file();
  await g.charger();
  assert.equal(g.lire().cours.suivis.e1['2026-12-24'].presence, 'absent');
  m.etat.enLigne = true;
  await m.service.enregistrer([{ id: 'y', type: 'periode', classe: 'Tle', periode: PERIODE }, { id: 'z', type: 'eleve', eleve: eleve(9, { classe: 'Tle' }) }]);
  await g.synchroniser();
  assert.deepEqual([g.lire().aEnvoyer, g.lire().refus], [0, null]);
  const c = await m.service.cours();
  assert.equal(c.suivis.e1['2026-12-24'].presence, 'absent');
  assert.ok(c.eleves.some((e) => e.id === 'e9') && g.lire().cours.eleves.some((e) => e.id === 'e9'));
});

test('admin : 10 élèves retenus au plus, premier du lycée enregistré', async () => {
  const a = new AdminDemo(monde().outils);
  const { cours } = await a.donnees();
  for (const e of cours.eleves.slice(0, 10)) await a.retenir(e.id, true);
  await assert.rejects(a.retenir(cours.eleves[10].id, true), (e) => e instanceof ErreurService && /10 élèves/.test(e.message));
  await a.retenir(cours.eleves[0].id, true);
  await a.retenir(cours.eleves[0].id, false);
  await a.retenir(cours.eleves[10].id, true);
  assert.equal((await a.donnees()).retenus.length, 10);
  const premier = { nom: 'Essai Premier', classe: 'Tle', etablissement: 'Lycée Essai', moyenne: 16.5, telephone: '', tuteur: '', prime: 50000 };
  await a.enregistrerPremier(premier);
  assert.deepEqual((await a.donnees()).premier, premier);
  await assert.rejects(a.enregistrerPremier({ ...premier, nom: ' ' }));
});
