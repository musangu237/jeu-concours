// Scène des cours de remise à niveau : liste, appel d'un jour passé sans réseau, plusieurs jours pour un élève, exports.
const fs = require('fs');
const assert = require('node:assert/strict');

const jour = (n) => new Date(Date.now() + 3600_000 + n * 86400_000).toISOString().slice(0, 10);
const lisible = (j) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(j)).replace('1er', '1');

module.exports = async function cours(telephone) {
  const t = await telephone('cours', { width: 360, height: 740 });
  const base = t.bases;
  await t.toucher('Cours de remise à niveau');
  await t.ecrire('Ton nom', 'M. Essai');
  await t.ecrire('Ton établissement', 'Lycée Essai');
  await t.ecrire('Ton numéro WhatsApp', '600000033');
  await t.toucher('Continuer');
  await t.ecrire('Code à 6 chiffres', '111111');
  await t.toucher('Entrer');
  await t.voir('Ce code est faux.');
  await t.ecrire('Code à 6 chiffres', '246810');
  await t.capture('code');
  await t.toucher('Entrer');
  await t.voir('Choisis une classe.');
  await t.toucher('2nde', 'radio');
  await t.voir('Aucun élève en 2nde');
  await t.toucher('Ajouter des élèves');
  await t.ecrire('Élèves', '1. Essai Kilo\n2) Essai Lima\n\n- Essai Mike');
  await t.capture('ajouter');
  await t.toucher('Ajouter 3 élèves');
  await t.voir('3 élèves en 2nde');
  // Un doublon est signalé.
  await t.toucher('Ajouter des élèves');
  await t.ecrire('Élèves', 'essai kilo\nEssai Novembre');
  await t.toucher('Ajouter 2 élèves');
  await t.voir('Déjà dans la liste');
  await t.toucher('Ne pas les ajouter');
  await t.voir('4 élèves en 2nde');

  // L'appel d'hier, sans réseau.
  await t.page.evaluate(async () => { for (const s of document.scripts) if (s.src) await fetch(s.src); });
  await t.page.waitForTimeout(1200);
  await t.ctx.setOffline(true);
  await t.toucher("Faire l'appel");
  await t.voir(lisible(jour(0)));
  assert.ok(await t.page.getByRole('button', { name: "Jour d'après" }).filter({ visible: true }).isDisabled());
  await t.toucher("Jour d'avant");
  await t.voir(lisible(jour(-1)));
  await t.toucher('Absent : Essai Lima', 'radio');
  await t.toucher('Les 3 autres sont présents');
  await t.voir('Tous les élèves sont notés.');
  await t.toucher('Retard : Essai Mike', 'radio');
  await t.toucher('Ajouter assiduité, note, remarque');
  await t.toucher('Très bien', 'radio');
  await t.ecrire('Note sur 20', '14,5');
  await t.ecrire('Remarque', 'Participe bien');
  await t.capture('appel', true);
  await t.toucher('Choisir un autre jour');
  await t.capture('appel-calendrier');
  await t.retour();
  await t.voir(/à envoyer\. Ils partiront/);
  await t.capture('classe-sans-reseau', true);
  await t.ctx.setOffline(false);
  await t.page.getByText(/à envoyer\. Ils partiront/).filter({ visible: true }).waitFor({ state: 'detached' });
  let b = await t.base();
  const id = (nom) => b.cours.eleves.find((e) => e.nom === nom).id;
  assert.deepEqual(['Essai Kilo', 'Essai Lima', 'Essai Mike', 'Essai Novembre'].map((n) => b.cours.suivis[id(n)][jour(-1)].presence), ['present', 'absent', 'retard', 'present']);
  assert.deepEqual(b.cours.suivis[id('Essai Kilo')][jour(-1)], { presence: 'present', assiduite: 'tres_bien', note: 14.5, remarque: 'Participe bien', par: 'M. Essai' });

  // Un élève : plusieurs jours passés d'un coup.
  await t.toucher('Essai Lima');
  await t.voir('Touche un ou plusieurs jours, même passés.');
  for (const n of [-1, -2, -3]) {
    const cible = t.page.getByRole('checkbox', { name: new RegExp(`^${lisible(jour(n))}`) }).filter({ visible: true });
    if (!(await cible.count())) await t.toucher("Mois d'avant");
    await cible.first().click();
  }
  await t.voir('3 jours choisis');
  await t.capture('eleve-jours', true);
  await t.toucher('Présent : les jours choisis', 'radio');
  await t.voir('Venu 3 jours sur 3');
  await t.toucher("Modifier l'élève");
  await t.toucher('Fille', 'radio');
  await t.ecrire('Numéro du tuteur (facultatif)', '600000044');
  await t.capture('modifier', true);
  await t.toucher('Enregistrer');
  await t.voir(/Appeler le tuteur/);
  await t.page.waitForTimeout(1200);
  b = await t.base();
  assert.equal(Object.keys(b.cours.suivis[id('Essai Lima')]).length, 3);
  assert.equal(b.cours.eleves.find((e) => e.nom === 'Essai Lima').tuteur, '+237600000044');

  // Tout reste après avoir fermé l'application, sans redemander le code.
  await t.page.goto(base);
  await t.toucher('Cours de remise à niveau');
  await t.voir('4 élèves en 2nde');

  await t.organisateur();
  await t.toucher('Cours de remise à niveau');
  await t.toucher('2nde', 'radio');
  await t.voir('4 élèves, 3 jours de cours');
  await t.capture('organisateur', true);
  for (const [bouton, attendu] of [
    ['Élèves et totaux pour Excel', 'Essai Lima;2nde;Lycée;Lycée Essai;Fille;"=""+237600000044""";3;3;0;0;0;100;;'],
    ['Jour par jour pour Excel', ';Essai Kilo;2nde;Présent;Très bien;14,5;Participe bien;M. Essai'],
  ]) {
    const [csv] = await Promise.all([t.page.waitForEvent('download'), t.toucher(bouton)]);
    const contenu = fs.readFileSync(await csv.path(), 'utf8');
    assert.ok(contenu.includes(attendu), contenu);
  }
  // Un nouveau code ferme l'accès de l'ancien.
  await t.toucher('Changer le code');
  await t.ecrire('Nouveau code à 6 chiffres', '135790');
  await t.toucher('Garder ce code');
  await t.toucher('Changer');
  await t.voir('135790');
  // La somme à gagner, écrite par l'organisateur.
  await t.page.goto(`${base}/organisateur/reglages`);
  await t.ecrire('Somme à gagner, en FCFA (vide : pas encore décidée)', '50 000');
  await t.toucher('Enregistrer');
  await t.page.waitForTimeout(400);
  await t.page.goto(`${base}/reglement`);
  await t.voir(/50\s000\sFCFA/);
  await t.capture('reglement', true);
  await t.page.goto(`${base}/cours`);
  await t.voir(/entre le code des enseignants/);
  return t;
};
