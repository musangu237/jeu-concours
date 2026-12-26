/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FileAttente } from '@/etat/file-attente';
import { ErreurService } from '@/services/contrat';
import { IMAGES, dossier, identite, monde } from './outils';

const erreur = (code: string) => (e: unknown) => e instanceof ErreurService && e.code === code;

async function valide(m: ReturnType<typeof monde>, n: number) {
  const e = await m.service.inscrire(dossier(n));
  await m.admin();
  await m.service.decider(e.id, { type: 'valider', moyenne: 14 });
  return e.id;
}

test('3 places et 5 inscriptions en même temps : seules 3 passent', async () => {
  const m = monde();
  await m.admin();
  const c = await m.service.concours();
  const prises = 1000 - c.placesRestantes;
  await m.service.modifierReglages({ ...c, places: prises + 3 });
  const r = await Promise.allSettled([1, 2, 3, 4, 5].map((n) => m.service.inscrire(dossier(n))));
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 3);
  assert.ok(r.filter((x) => x.status === 'rejected').every((x) => erreur('complet')((x as PromiseRejectedResult).reason)));
  assert.equal((await m.service.concours()).placesRestantes, 0);
});

test('jamais plus de 1 000 places', async () => {
  const m = monde();
  await m.admin();
  const c = await m.service.concours();
  await assert.rejects(m.service.modifierReglages({ ...c, places: 1001 }), erreur('donnees'));
});

test('un dossier envoyé deux fois ne compte qu’une fois ; code à 8 chiffres', async () => {
  const m = monde();
  const [a, b] = await Promise.all([m.service.inscrire(dossier(1)), m.service.inscrire(dossier(1))]);
  assert.equal(a.code, b.code);
  assert.match(a.code, /^\d{8}$/);
  assert.equal((await m.service.mesEleves()).length, 1);
});

test("l'élève vu depuis le téléphone n'a ni numéro ni bulletin", async () => {
  const m = monde();
  const e = await m.service.inscrire(dossier(1));
  assert.ok(!JSON.stringify(e).includes('+237'));
  assert.ok(!JSON.stringify(e).includes('bulletin'));
});

test('homonyme : accepté et signalé', async () => {
  const m = monde();
  await m.service.inscrire(dossier(1));
  assert.equal(await m.service.dejaInscrit(identite(1, { nom: 'ESSAI1' })), true);
  assert.equal(await m.service.dejaInscrit(identite(2)), false);
  const e = await m.service.inscrire({ ...dossier(1), id: 'autre' });
  await m.admin();
  assert.equal((await m.service.candidat(e.id)).homonyme, true);
});

test('sans ses images ou avec les inscriptions fermées, le dossier ne passe pas', async () => {
  const m = monde();
  await assert.rejects(m.service.inscrire({ ...dossier(1), images: { ...IMAGES, bulletin: '' } }), erreur('donnees'));
  await m.admin();
  await m.service.modifierReglages({ ...(await m.service.concours()), inscriptionsOuvertes: false });
  await assert.rejects(m.service.inscrire(dossier(1)), erreur('ferme'));
});

test('correction : seulement les éléments demandés', async () => {
  const m = monde();
  const e = await m.service.inscrire(dossier(1));
  await m.admin();
  await m.service.decider(e.id, { type: 'corriger', elements: ['bulletin'], motif: 'Flou' });
  await assert.rejects(m.service.corriger(e.id, { nom: 'Pirate' }), erreur('donnees'));
  const r = await m.service.corriger(e.id, { nom: 'Pirate', bulletin: 'mem:nouveau' });
  assert.equal(r.statut, 'en_attente');
  assert.equal(r.nom, 'Essai1');
  assert.equal((await m.service.candidat(e.id)).bulletin, 'mem:nouveau');
});

test('5 codes faux : le téléphone attend 15 minutes, même après un redémarrage', async () => {
  const m = monde();
  for (let i = 0; i < 4; i++) await assert.rejects(m.service.retrouver('00000000'), erreur('introuvable'));
  await assert.rejects(m.service.retrouver('00000000'), erreur('attendre'));
  await assert.rejects(m.service.retrouver('48291373'), erreur('attendre'));
  assert.ok(m.donnees.get('demo:base')!.includes('"jusqua":' + (m.etat.heure + 900_000)));
  m.etat.heure += 900_001;
  assert.equal((await m.service.retrouver('48291373')).code, '48291373');
});

test('quiz : fermé avant l’heure, un seul essai, le temps court après une coupure', async () => {
  const m = monde();
  const id = await valide(m, 1);
  await assert.rejects(m.service.demarrerQuiz(id), erreur('quiz'));
  m.etat.heure += 16 * 60_000;
  const s = await m.service.demarrerQuiz(id);
  assert.equal(s.questions.length, 20);
  assert.ok(!JSON.stringify(s).includes('bonne'));
  await m.service.enregistrerReponses(id, { [s.questions[0].id]: '0' });
  m.etat.heure += 4 * 60_000;
  const reprise = await m.service.demarrerQuiz(id);
  assert.equal(reprise.fin, s.fin);
  assert.deepEqual(reprise.questions, s.questions);
  assert.deepEqual(reprise.reponses, { [s.questions[0].id]: '0' });
  await m.service.terminerQuiz(id, {});
  await assert.rejects(m.service.demarrerQuiz(id), erreur('quiz'));
});

test('quiz : score juste, résultats cachés avant la publication', async () => {
  const m = monde();
  const id = await valide(m, 1);
  m.etat.heure += 16 * 60_000;
  const s = await m.service.demarrerQuiz(id);
  const banque = await m.service.questions('primaire');
  const bonnes: Record<string, string> = {};
  s.questions.forEach((q, i) => {
    const vraie = banque.find((x) => x.id === q.id)!;
    const juste = q.choix.find((c) => c.texte === vraie.choix[vraie.bonne])!.id;
    if (i < 15) bonnes[q.id] = juste;
    else if (i < 18) bonnes[q.id] = q.choix.find((c) => c.id !== juste)!.id;
  });
  m.etat.heure += 90_000;
  await m.service.terminerQuiz(id, bonnes);
  assert.equal((await m.service.mesEleves())[0].resultat, null);
  assert.deepEqual(await m.service.classement('primaire'), []);
  await m.service.modifierReglages({ ...(await m.service.concours()), resultatsPublies: true });
  const r = (await m.service.mesEleves())[0].resultat!;
  assert.equal(r.score, 15);
  assert.equal(r.dureeMs, 90_000);
  const c = await m.service.classement('primaire');
  assert.ok(c.some((l) => l.score === 15 && l.initiale === 'E'));
  assert.ok(!JSON.stringify(c).includes('Essai1'));
});

test('quiz abandonné : compte 10 minutes avec les réponses reçues', async () => {
  const m = monde();
  const id = await valide(m, 1);
  m.etat.heure += 16 * 60_000;
  await m.service.demarrerQuiz(id);
  m.etat.heure += 3600_000;
  assert.equal((await m.service.candidat(id)).resultat!.dureeMs, 600_000);
});

test('sans connexion organisateur, aucune donnée ne sort', async () => {
  const m = monde();
  for (const f of [() => m.service.tableauDeBord(), () => m.service.candidats({}, 0, 50), () => m.service.candidat('exemple-1'),
    () => m.service.exporter(), () => m.service.questions('lycee'), () => m.service.supprimer('exemple-1')])
    await assert.rejects(f(), erreur('session'));
});

test('recherche et filtres', async () => {
  const m = monde();
  await m.admin();
  assert.equal((await m.service.candidats({}, 0, 10)).lignes.length, 10);
  assert.equal((await m.service.candidats({}, 0, 50)).total, 30);
  assert.equal((await m.service.candidats({ recherche: 'ines djomo' }, 0, 50)).total, 1);
  assert.equal((await m.service.candidats({ recherche: '4829 1373' }, 0, 50)).total, 1);
  assert.equal((await m.service.candidats({ statut: 'refuse' }, 0, 50)).total, 2);
});

test('file d’attente : sans réseau le dossier attend, puis part tout seul une seule fois', async () => {
  const m = monde();
  const f = new FileAttente({ ...m.outils, service: m.service });
  const recus: string[] = [];
  f.surReception((e) => recus.push(e.code));
  m.etat.enLigne = false;
  const id = await f.ajouter(identite(1), null, IMAGES);
  await f.envoyer();
  assert.equal(f.lire().length, 1);
  // L'application est fermée puis rouverte.
  const g = new FileAttente({ ...m.outils, service: m.service });
  g.surReception((e) => recus.push(e.code));
  await g.charger();
  assert.equal(g.lire()[0].id, id);
  m.etat.enLigne = true;
  await Promise.all([g.envoyer(), g.envoyer(), g.envoyer()]);
  assert.equal(g.lire().length, 0);
  assert.equal(recus.length, 1);
  assert.deepEqual([...m.images.keys()].filter((k) => k.startsWith('local-')), [`local-${id}-vignette`]);
});

test('file d’attente : un refus est affiché et ne bloque pas les suivants', async () => {
  const m = monde();
  const f = new FileAttente({ ...m.outils, service: m.service });
  await f.ajouter(identite(1, { classe: 'Inconnue' }), null, IMAGES);
  await f.ajouter(identite(2), null, IMAGES);
  await f.envoyer();
  assert.equal(f.lire().length, 1);
  assert.match(f.lire()[0].erreur!, /classe/);
});
