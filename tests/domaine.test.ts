/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { afficherTelephone, lienWhatsApp, versInternational } from '@/domaine/telephone';
import { cleEleve } from '@/domaine/texte';
import { chrono, decouper, ecrireDate, lireDate } from '@/domaine/dates';
import { MODELE_QUESTIONS, csvCandidats, decoderTexte, lireCsv, lireQuestions, verifierQuestion } from '@/domaine/csv';
import { classer, etatQuiz, inscriptionsPossibles } from '@/domaine/quiz';
import { controler, formulaireVide } from '@/domaine/formulaire';
import { questionsExemple } from '@/services/demo/questions';

test('téléphones : +237 et 9 chiffres par défaut', () => {
  assert.equal(versInternational('6 99 00 11 22'), '+237699001122');
  assert.equal(versInternational('237699001122'), '+237699001122');
  assert.equal(versInternational('00237 699 00 11 22'), '+237699001122');
  assert.equal(versInternational('69900112'), null);
  assert.equal(versInternational('6990011223'), null);
  assert.equal(versInternational(''), null);
  assert.equal(versInternational('06 12 34 56 78', '+33'), '+33612345678');
  assert.equal(versInternational('+33612345678'), '+33612345678');
  assert.equal(versInternational('612345678', 'abc'), null);
  assert.equal(afficherTelephone('+237699001122'), '+237 6 99 00 11 22');
  assert.equal(lienWhatsApp('a b', '+237699001122'), 'https://wa.me/237699001122?text=a%20b');
});

test('même élève malgré les accents, la casse et les espaces', () => {
  const a = { nom: 'NGO  Étoa', prenom: 'Zoé', etablissement: 'Collège St-Jean', classe: '6e' };
  assert.equal(cleEleve(a), cleEleve({ nom: 'ngo etoa', prenom: 'ZOE ', etablissement: 'college st jean', classe: '6E' }));
  assert.notEqual(cleEleve(a), cleEleve({ ...a, classe: '5e' }));
});

test("dates à l'heure du Cameroun", () => {
  assert.equal(lireDate('24/12/2026 15:30'), '2026-12-24T14:30:00.000Z');
  assert.equal(lireDate('24/12/2026'), '2026-12-23T23:00:00.000Z');
  assert.equal(lireDate('31/02/2026 10:00'), null);
  assert.equal(lireDate('demain'), null);
  assert.equal(ecrireDate('2026-12-24T14:30:00.000Z'), '24/12/2026 15:30');
  assert.deepEqual(decouper(90061_000), { jours: 1, heures: 1, minutes: 1, secondes: 1 });
  assert.equal(chrono(600_000), '10:00');
});

test('CSV : séparateurs, guillemets, accents Excel', () => {
  assert.deepEqual(lireCsv('a;"b;""c""\nd";e\r\n;;\r\n'), [['a', 'b;"c"\nd', 'e']]);
  assert.deepEqual(lireCsv('a,b\n1,2'), [['a', 'b'], ['1', '2']]);
  assert.equal(decoderTexte(new TextEncoder().encode('Collège été €')), 'Collège été €');
  assert.equal(decoderTexte(Uint8Array.from([0x43, 0x6f, 0x6c, 0x6c, 0xe8, 0x67, 0x65])), 'Collège');
  assert.equal(decoderTexte(Uint8Array.from([0x41, 0xe8])), 'Aè');
  assert.equal(lireQuestions(MODELE_QUESTIONS).questions.length, 1);
  const r = lireQuestions('Niveau;Question;a;b;c;d;bonne\nCollège;Q ?;1;2;3;4;4\nautre;Q;1;2;3;4;1\nlycée;Q;1;1;3;4;1\nlycée;Q;1;2;3;4;5');
  assert.equal(r.questions[0].bonne, 3);
  assert.equal(r.erreurs.length, 3);
});

test('export : accents, zéros gardés, pas de formule', () => {
  const t = csvCandidats([{
    id: '1', code: '00120034', nom: '=1+1', prenom: 'Zoé; A', classe: '6e', etablissement: 'E', niveau: 'college', statut: 'valide',
    homonyme: false, enseignant: null, enseignantComplet: null, whatsapp: '+237600000001', telephone: '+237600000001', tuteur: '+237600000001',
    inscritLe: '2026-12-24T14:30:00.000Z', moyenne: 12.5, motif: null, aCorriger: [], resultat: null,
  }]);
  assert.ok(t.startsWith('\uFEFFCode;Nom'));
  const ligne = lireCsv(t)[1];
  assert.equal(ligne[0], '="00120034"');
  assert.equal(ligne[1], "'=1+1");
  assert.equal(ligne[2], 'Zoé; A');
  assert.equal(ligne[8], '12,5');
});

test('classement : score, puis temps, ex aequo au même rang', () => {
  const r = classer([
    { id: 'a', score: 15, dureeMs: 300 }, { id: 'b', score: 18, dureeMs: 500 },
    { id: 'c', score: 15, dureeMs: 200 }, { id: 'd', score: 15, dureeMs: 300 }, { id: 'e', score: 1, dureeMs: 1 },
  ]);
  assert.deepEqual(r.map((x) => [x.id, x.rang]), [['b', 1], ['c', 2], ['a', 3], ['d', 3], ['e', 5]]);
});

test('ouverture du quiz et des inscriptions', () => {
  const d = Date.parse('2026-01-10T10:00:00Z');
  const r = { quizDebut: '2026-01-10T10:00:00Z', quizFin: '2026-01-10T12:00:00Z' };
  assert.equal(etatQuiz({ quizDebut: null, quizFin: null }, d), 'sans_date');
  assert.equal(etatQuiz(r, d - 1), 'avant');
  assert.equal(etatQuiz(r, d), 'ouvert');
  assert.equal(etatQuiz(r, d + 7200_000), 'fini');
  assert.equal(inscriptionsPossibles({ inscriptionsOuvertes: true, finInscriptions: '2026-01-10T10:00:00Z' }, d), false);
  assert.equal(inscriptionsPossibles({ inscriptionsOuvertes: false, finInscriptions: null }, d), false);
});

test("formulaire : tout est obligatoire, une correction ne demande que l'élément", () => {
  assert.equal(Object.keys(controler(formulaireVide()).erreurs).length, 10);
  const r = controler(formulaireVide({ bulletin: 'x' }), ['bulletin'], false);
  assert.deepEqual(r, { erreurs: {}, identite: {} });
});

test("questions d'exemple : au moins 20 par niveau, toutes correctes de forme", () => {
  const q = questionsExemple();
  for (const n of ['primaire', 'college', 'lycee']) assert.ok(q.filter((x) => x.niveau === n).length >= 20);
  assert.deepEqual(q.map(verifierQuestion).filter(Boolean), []);
  assert.equal(new Set(q.map((x) => x.texte)).size, q.length);
});
