// Joue les deux applications dans un navigateur, avec des élèves inventés. Captures dans outils/scenes/.sortie
// Usage : npm run scenes   (demande Playwright)
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');

const SORTIE = path.join(__dirname, '.sortie');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon' };
fs.rmSync(SORTIE, { recursive: true, force: true });
fs.mkdirSync(SORTIE, { recursive: true });

// Un serveur par scène. Les deux applications partagent alors la même mémoire de navigateur, comme elles partageront la base.
function servir() {
  const s = { appli: 'enseignant' };
  s.http = http.createServer((q, r) => {
    const dist = path.join(__dirname, '../../dist', s.appli);
    let f = path.join(dist, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dist, 'index.html');
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => s.http.listen(0, '127.0.0.1', () => { s.url = `http://127.0.0.1:${s.http.address().port}`; ok(s); }));
}

let nav;

async function telephone(nom, appli, taille = { width: 360, height: 740 }) {
  const serveur = await servir();
  serveur.appli = appli;
  const ctx = await nav.newContext({ viewport: taille, locale: 'fr-FR', timezoneId: 'Africa/Douala', acceptDownloads: true, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED/.test(m.text()) && erreurs.push(m.text()));
  let n = 0;
  const visible = (l) => l.filter({ visible: true }).first();
  const t = {
    ctx, page, erreurs, serveur, visible,
    ouvrir: async (a = serveur.appli) => { serveur.appli = a; await page.goto(serveur.url); },
    voir: (texte) => visible(page.getByText(texte)).waitFor(),
    absent: async (texte) => assert.equal(await page.getByText(texte).filter({ visible: true }).count(), 0, `« ${texte} » ne doit pas être visible`),
    toucher: (texte, role = 'button', exact = true) => visible(page.getByRole(role, { name: texte, exact })).click(),
    retour: async () => { await t.toucher('Retour'); await page.waitForTimeout(300); },
    ecrire: (champ, valeur) => visible(page.getByLabel(champ, { exact: true })).fill(valeur),
    base: () => page.evaluate(() => JSON.parse(localStorage.getItem('essai:base'))),
    fichier: async (bouton) => {
      const [f] = await Promise.all([page.waitForEvent('download'), t.toucher(bouton)]);
      return fs.readFileSync(await f.path(), 'utf8');
    },
    capture: async (titre) => {
      await page.waitForTimeout(350);
      const h = await page.evaluate(() => Math.max(innerHeight, ...[...document.querySelectorAll('div')].filter((d) => d.offsetParent && d.scrollHeight > d.clientHeight + 4 && getComputedStyle(d).overflowY === 'auto').map((d) => d.scrollHeight + 160)));
      await page.setViewportSize({ width: taille.width, height: Math.min(h, 1700) });
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(SORTIE, `${nom}-${String(++n).padStart(2, '0')}-${titre}.png`) });
      await page.setViewportSize(taille);
    },
  };
  await page.goto(serveur.url);
  return t;
}

const jour = (n) => new Date(Date.now() + 3600_000 + n * 86400_000).toISOString().slice(0, 10);
const lisible = (j) => {
  const l = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(j)).replace('1er', '1');
  return l[0].toUpperCase() + l.slice(1);
};

const scenes = {
  /** Un enseignant ouvre deux classes, inscrit, fait l'appel sans réseau ; l'administrateur voit et choisit. */
  async complet() {
    const t = await telephone('complet', 'enseignant');
    await t.voir('Votre nom');
    await t.capture('nom');
    await t.ecrire('Votre nom', 'M. Essai');
    await t.toucher('Continuer');
    await t.voir('Ajoutez votre première classe.');
    await t.toucher('Ajouter une classe');
    await t.toucher('2nde', 'checkbox');
    await t.toucher('1re', 'checkbox');
    const date = async (champ, n) => {
      await t.toucher(champ);
      const cible = t.page.getByRole('checkbox', { name: lisible(jour(n)), exact: true }).filter({ visible: true });
      await t.visible(t.page.getByRole('button', { name: 'Mois suivant' })).waitFor();
      if (!(await cible.count())) await t.toucher(n < 0 ? 'Mois précédent' : 'Mois suivant');
      await cible.first().click();
    };
    await date('Début des cours', -4);
    await date('Fin des cours', -6);
    await t.voir('La date de fin doit suivre la date de début.');
    // Une fin déjà choisie : le calendrier s'ouvre sur son mois.
    await date('Fin des cours', 12);
    await t.absent('La date de fin doit suivre la date de début.');
    await t.toucher('Début des cours');
    await t.capture('dates');
    await t.toucher('Enregistrer');
    await t.voir(/^Du \d\d\/\d\d\/\d{4} au/);
    await t.capture('accueil');
    await t.toucher('2nde');
    await t.voir('0 élève');
    await t.toucher('Ajouter des élèves');
    await t.ecrire('Nom et prénom, un élève par ligne', '1. Essai Kilo\n2) Essai Lima\n\n- Essai Mike');
    await t.capture('ajouter');
    await t.toucher('Ajouter 3 élèves');
    await t.voir('3 élèves');
    await t.toucher('Ajouter des élèves');
    await t.ecrire('Nom et prénom, un élève par ligne', 'essai kilo\nEssai Novembre');
    await t.toucher('Ajouter 2 élèves');
    await t.voir('Déjà dans la liste');
    await t.toucher('Ne pas ajouter');
    await t.voir('4 élèves');

    await t.page.waitForTimeout(1200);
    await t.ctx.setOffline(true);
    await t.toucher("Faire l'appel");
    await t.voir(lisible(jour(0)));
    assert.ok(await t.visible(t.page.getByRole('button', { name: 'Jour suivant' })).isDisabled());
    await t.toucher('Choisir le jour');
    // Du début jusqu'à aujourd'hui : 5 jours, pas un de plus.
    assert.equal(await t.page.getByRole('checkbox').filter({ visible: true }).count(), 5);
    await t.capture('appel-jours');
    await t.toucher(lisible(jour(-4)), 'checkbox');
    assert.ok(await t.visible(t.page.getByRole('button', { name: 'Jour précédent' })).isDisabled());
    await t.toucher('Absent : Essai Lima', 'radio');
    await t.toucher('Marquer les 3 restants présents');
    await t.toucher('Retard : Essai Mike', 'radio');
    await t.toucher('Assiduité, note, remarque');
    await t.toucher('Très bien', 'radio');
    await t.ecrire('Note sur 20', '14,5');
    await t.ecrire('Remarque', 'Participe bien');
    await t.capture('appel');
    await t.retour();
    await t.capture('classe');
    await t.retour();
    await t.voir(/en attente de réseau/);
    await t.ctx.setOffline(false);
    await t.visible(t.page.getByText(/en attente de réseau/)).waitFor({ state: 'detached' });
    const b = await t.base();
    const id = (nom) => b.cours.eleves.find((e) => e.nom === nom).id;
    assert.deepEqual(b.cours.suivis[id('Essai Kilo')][jour(-4)], { presence: 'present', assiduite: 'tres_bien', note: 14.5, remarque: 'Participe bien', par: 'M. Essai' });
    assert.deepEqual(['Essai Lima', 'Essai Mike'].map((n) => b.cours.suivis[id(n)][jour(-4)].presence), ['absent', 'retard']);

    // Un élève : plusieurs jours d'un coup.
    await t.toucher('2nde');
    await t.toucher('Essai Lima');
    await t.voir('Sélectionnez un ou plusieurs jours');
    assert.equal(await t.page.getByRole('checkbox').filter({ visible: true }).count(), 5);
    for (const n of [-1, -2, -3]) await t.toucher(lisible(jour(n)), 'checkbox');
    await t.voir('3 jours sélectionnés');
    await t.capture('eleve');
    await t.toucher('Présent : jours sélectionnés', 'radio');
    await t.voir('Présent 3 jours sur 4');
    await t.toucher('Modifier');
    await t.toucher('Fille', 'radio');
    await t.ecrire('Établissement', 'Lycée Essai');
    await t.ecrire('Téléphone du tuteur', '600000044');
    await t.capture('modifier');
    await t.toucher('Enregistrer');
    await t.voir('2nde · Lycée Essai');
    await t.page.waitForTimeout(1200);
    // Rouvrir l'application : rien à ressaisir.
    await t.ouvrir();
    await t.voir('M. Essai');

    // L'administrateur, sur les mêmes données.
    await t.ouvrir('admin');
    await t.voir('0 sur 10 élèves retenus');
    await t.capture('admin-accueil');
    await t.toucher('Tous les élèves');
    await t.toucher('Présence', 'radio');
    await t.voir('Essai Lima');
    const ordre = () => t.page.getByRole('checkbox').filter({ visible: true }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label')));
    assert.equal((await ordre())[0], 'Retenir Essai Lima');
    await t.toucher('Note', 'radio');
    await t.page.waitForTimeout(200);
    assert.equal((await ordre())[0], 'Retenir Essai Kilo');
    await t.toucher('Retenir Essai Kilo', 'checkbox');
    await t.voir('Retenus 1/10');
    await t.capture('admin-eleves');
    await t.toucher('Essai Kilo');
    await t.voir('Retenu pour la formation en IA');
    await t.voir('Participe bien');
    await t.capture('admin-eleve');
    await t.ouvrir('admin');
    await t.toucher('Premier du lycée');
    await t.ecrire('Nom et prénom', 'Essai Premier');
    await t.toucher('Tle', 'radio');
    await t.ecrire('Lycée', 'Lycée Essai');
    await t.ecrire('Moyenne sur 20', '16,5');
    await t.ecrire('Téléphone', '600000055');
    await t.ecrire('Prime (FCFA)', '50 000');
    await t.capture('admin-premier');
    await t.toucher('Enregistrer');
    await t.voir('Essai Premier');
    assert.equal((await t.base()).premier.prime, 50000);
    const totaux = await t.fichier('Totaux par élève');
    assert.ok(totaux.includes('Essai Lima;2nde;Lycée Essai;F;"=""+237600000044""";4;3;0;1;0;75;;;') && /Essai Kilo;.*;Oui\r\n/.test(totaux), totaux);
    const jours = await t.fichier('Présences jour par jour');
    assert.ok(jours.includes(';Essai Kilo;2nde;Présent;Très bien;14,5;Participe bien;M. Essai'), jours);
    return t;
  },

  /** L'application de l'administrateur seule, avec ses élèves inventés. */
  async admin() {
    const t = await telephone('admin', 'admin');
    await t.voir('14 élèves');
    await t.capture('accueil');
    await t.toucher('Tous les élèves');
    await t.toucher('Présence', 'radio');
    await t.capture('liste');
    const cases = t.page.getByRole('checkbox').filter({ visible: true });
    for (let i = 0; i < 10; i++) { await cases.nth(i).click(); await t.voir(`Retenus ${i + 1}/10`); }
    await cases.nth(10).click();
    await t.voir(/10 élèves sont déjà retenus/);
    await t.capture('dix');
    await t.toucher("D'accord");
    await t.toucher('Retenus 10/10', 'radio');
    assert.equal(await cases.count(), 10);
    await t.retour();
    await t.voir('10 sur 10 élèves retenus');
    return t;
  },
};

(async () => {
  nav = await chromium.launch();
  const choix = process.argv.slice(2);
  const noms = Object.keys(scenes).filter((n) => !choix.length || choix.includes(n));
  const r = await Promise.allSettled(noms.map(async (n) => {
    const debut = Date.now();
    const t = await scenes[n]().catch(async (e) => {
      for (const c of nav.contexts()) for (const p of c.pages()) await p.screenshot({ path: path.join(SORTIE, `ECHEC-${nav.contexts().indexOf(c)}.png`) }).catch(() => undefined);
      throw e;
    });
    assert.deepEqual(t.erreurs, [], 'aucune erreur dans la console');
    return Math.round((Date.now() - debut) / 1000);
  }));
  r.forEach((x, i) => console.log(x.status === 'fulfilled' ? `OK     ${noms[i]} (${x.value} s)` : `ECHEC  ${noms[i]}\n${x.reason.stack}`));
  await nav.close();
  process.exit(r.every((x) => x.status === 'fulfilled') ? 0 : 1);
})();
