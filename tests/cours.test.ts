/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appliquer, coursVide, joursDeClasse, lireNoms, lireNote, phraseResume, resumer, type EleveCours, type Suivi } from '@/domaine/cours';
import { csvCours } from '@/domaine/csv';
import { jourDe, jourLisible, plusJours, plusMois, semaines } from '@/domaine/dates';
import { sommeLisible } from '@/domaine/texte';
import { FileCours } from '@/etat/file-cours';
import { ErreurService } from '@/services/contrat';
import { baseDepart } from '@/services/demo/donnees';
import { monde } from './outils';

const eleve = (n: number, plus: Partial<EleveCours> = {}): EleveCours => ({ id: `e${n}`, nom: `Essai ${n}`, classe: '1re', etablissement: 'Lycée Essai', sexe: null, tuteur: '', ...plus });
const suivi = (plus: Partial<Suivi> = {}): Suivi => ({ presence: 'present', assiduite: null, note: null, remarque: '', par: 'M. Essai', ...plus });
const erreur = (code: string) => (e: unknown) => e instanceof ErreurService && e.code === code;
const HIER = '2026-12-25';

const fileDe = (m: ReturnType<typeof monde>) => new FileCours({ ...m.outils, service: m.service });

test('jours : heure du Cameroun, fin de mois, semaines du lundi au dimanche', () => {
  assert.equal(jourDe(Date.parse('2026-12-26T23:30:00Z')), '2026-12-27');
  assert.equal(plusJours('2027-01-01', -1), '2026-12-31');
  assert.equal(plusMois('2026-12', 1), '2027-01');
  assert.equal(jourLisible('2026-12-21'), 'lundi 21 décembre 2026');
  assert.deepEqual(semaines('2026-12')[0], [null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  assert.equal(semaines('2026-12').flat().filter(Boolean).length, 31);
});

test('liste collée : numéros et tirets enlevés ; note avec une virgule', () => {
  assert.deepEqual(lireNoms('1. Essai  Un\r\n2) Essai Deux\n\n- Essai Trois'), ['Essai Un', 'Essai Deux', 'Essai Trois']);
  assert.equal(lireNote('14,5'), 14.5);
  assert.equal(lireNote(''), null);
  assert.equal(lireNote('21'), undefined);
  assert.equal(sommeLisible(1250000), '1\u00a0250\u00a0000\u00a0FCFA');
});

test('résumé : un oubli de l’enseignant n’est pas une absence', () => {
  let c = coursVide();
  for (const n of [1, 2]) c = appliquer(c, { id: 'x', type: 'eleve', eleve: eleve(n) });
  const noter = (e: string, jour: string, s: Suivi) => { c = appliquer(c, { id: 'x', type: 'suivi', eleveId: e, jour, suivi: s }); };
  noter('e1', '2026-12-21', suivi({ assiduite: 'tres_bien', note: 12 }));
  noter('e1', '2026-12-22', suivi({ presence: 'retard', note: 15 }));
  noter('e1', '2026-12-23', suivi({ presence: 'absent' }));
  noter('e2', '2026-12-21', suivi());
  assert.equal(joursDeClasse(c, '1re').length, 3);
  assert.deepEqual(resumer(c.suivis.e1, 3), { joursClasse: 3, presents: 1, retards: 1, absents: 1, nonNotes: 0, assiduite: 3, moyenne: 13.5 });
  assert.equal(phraseResume(resumer(c.suivis.e2, 3)), 'Venu 1 jour sur 3 · 2 non notés');
  assert.match(csvCours(c, [{ nom: '1re', niveau: 'lycee' }]), /Essai 1;1re;Lycée;Lycée Essai;;;3;1;1;1;0;67;3;13,5\r\n/);
});

test('cours : il faut le code ; un nouveau code ferme l’ancien accès', async () => {
  const m = monde();
  await assert.rejects(m.service.cours(), erreur('acces'));
  await assert.rejects(m.service.rejoindreCours('000000'), erreur('introuvable'));
  await m.service.rejoindreCours('246810');
  assert.equal((await m.service.cours()).eleves.length, 8);
  await assert.rejects(m.service.coursOrganisateur(), erreur('session'));
  await m.admin();
  await m.service.changerCodeCours('135790');
  await assert.rejects(m.service.cours(), erreur('acces'));
  assert.ok(!JSON.stringify(await m.service.concours()).includes('135790'), 'le code ne sort jamais avec les réglages publics');
});

test('cours : jour futur, note fausse ou classe inconnue refusés, le reste passe', async () => {
  const m = monde();
  await m.service.rejoindreCours('246810');
  const { refus } = await m.service.enregistrerCours([
    { id: 'a', type: 'eleve', eleve: eleve(1) },
    { id: 'b', type: 'eleve', eleve: eleve(2, { classe: 'Inconnue' }) },
    { id: 'c', type: 'suivi', eleveId: 'e1', jour: '2026-12-27', suivi: suivi() },
    { id: 'd', type: 'suivi', eleveId: 'e1', jour: HIER, suivi: suivi({ note: 25 }) },
    { id: 'e', type: 'suivi', eleveId: 'e1', jour: HIER, suivi: suivi({ note: 11 }) },
  ]);
  assert.deepEqual(refus.map((r) => r.id), ['b', 'c', 'd']);
  assert.equal((await m.service.cours()).suivis.e1[HIER].note, 11);
});

test('cours sans réseau : gardé après une fermeture, puis envoyé ; un collègue n’est pas effacé', async () => {
  const m = monde();
  const f = fileDe(m);
  await f.charger();
  await f.rejoindre('246810');
  m.etat.enLigne = false;
  await f.noter([{ type: 'eleve', eleve: eleve(1) }]);
  await f.noter([{ type: 'suivi', eleveId: 'e1', jour: HIER, suivi: suivi() }]);
  await f.noter([{ type: 'suivi', eleveId: 'e1', jour: HIER, suivi: suivi({ presence: 'absent' }) }]);
  assert.equal(f.lire().aEnvoyer, 2);
  const g = fileDe(m);
  await g.charger();
  assert.equal(g.lire().cours.suivis.e1[HIER].presence, 'absent');
  m.etat.enLigne = true;
  await m.service.enregistrerCours([{ id: 'z', type: 'eleve', eleve: eleve(9) }]);
  await g.synchroniser();
  assert.equal(g.lire().aEnvoyer, 0);
  assert.equal(g.lire().refus, null);
  const c = await m.service.cours();
  assert.equal(c.suivis.e1[HIER].presence, 'absent');
  assert.ok(c.eleves.some((e) => e.id === 'e9') && g.lire().cours.eleves.some((e) => e.id === 'e9'));
});

test('cours : code changé, rien n’est perdu', async () => {
  const m = monde();
  const f = fileDe(m);
  await f.rejoindre('246810');
  await m.admin();
  await m.service.changerCodeCours('135790');
  await f.noter([{ type: 'eleve', eleve: eleve(1) }]);
  await f.envoyer();
  assert.equal(f.lire().acces, false);
  assert.equal(f.lire().aEnvoyer, 1);
  await f.rejoindre('135790');
  assert.equal(f.lire().aEnvoyer, 0);
  assert.ok((await m.service.cours()).eleves.some((e) => e.id === 'e1'));
});

test('un téléphone avec la première version de test garde ses données', async () => {
  const m = monde();
  const { cours, codeCours, accesCours, ...ancienne } = baseDepart(m.etat.heure);
  assert.ok(cours && codeCours && accesCours === null);
  const { prime, ...reglages } = ancienne.reglages;
  assert.equal(prime, null);
  m.donnees.set('demo:base', JSON.stringify({ ...ancienne, reglages: { ...reglages, nom: 'Gardé', lots: 'EXEMPLE : écris ici' }, acces: ['exemple-1'] }));
  const c = await m.service.concours();
  assert.equal(c.nom, 'Gardé');
  assert.equal(c.prime, null);
  assert.match(c.lots, /formation en IA/);
  assert.equal((await m.service.mesEleves()).length, 1);
  await m.service.rejoindreCours('246810');
});
