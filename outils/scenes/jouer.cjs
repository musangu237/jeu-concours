// Joue les scènes du cahier des charges dans un navigateur, avec des élèves inventés.
// Usage : npm run scenes   (demande Playwright). Captures dans outils/scenes/.sortie
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');

const DIST = path.join(__dirname, '../../dist/demo');
const SORTIE = path.join(__dirname, '.sortie');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon' };
fs.rmSync(SORTIE, { recursive: true, force: true });
fs.mkdirSync(SORTIE, { recursive: true });

const serveur = http.createServer((q, r) => {
  let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});

let nav, base;
const fichiers = {};

/** Fabrique une grande photo pleine de détails (visage dessiné ou faux bulletin), comme un vrai appareil. */
async function fabriquer() {
  const page = await nav.newPage();
  for (const type of ['photo', 'bulletin']) {
    const url = await page.evaluate((t) => {
      const [l, h] = t === 'photo' ? [2400, 3200] : [3000, 4000];
      const c = Object.assign(document.createElement('canvas'), { width: l, height: h });
      const x = c.getContext('2d');
      x.fillStyle = t === 'photo' ? '#9CC7E8' : '#FAF8F2'; x.fillRect(0, 0, l, h);
      if (t === 'photo') {
        x.fillStyle = '#F2B632'; x.fillRect(500, 2300, 1400, 900);
        x.fillStyle = '#8A5A3B'; x.beginPath(); x.ellipse(1200, 1500, 620, 800, 0, 0, 7); x.fill();
        x.fillStyle = '#2B1B12'; x.beginPath(); x.ellipse(1200, 900, 660, 420, 0, 0, 7); x.fill();
        for (const a of [960, 1440]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(a, 1480, 80, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(a, 1480, 40, 0, 7); x.fill(); }
        x.strokeStyle = '#5A1F1F'; x.lineWidth = 34; x.beginPath(); x.arc(1200, 1750, 220, 0.3, 2.8); x.stroke();
      } else {
        x.fillStyle = '#111'; x.font = 'bold 130px sans-serif'; x.fillText('BULLETIN EXEMPLE - Trimestre 1', 260, 340); x.font = '62px sans-serif';
        for (let i = 0; i < 30; i++) x.fillText(`Matière inventée ${i + 1} ........ ${8 + (i * 7) % 11},50 / 20 ........ Assez bien, continue`, 260, 560 + i * 108);
      }
      for (let i = 0; i < 60000; i++) { x.fillStyle = `rgba(${(i * 37) % 255},${(i * 91) % 255},${(i * 53) % 255},.25)`; x.fillRect((i * 7919) % l, (i * 104729) % h, 5, 5); }
      return c.toDataURL('image/jpeg', 0.95);
    }, type);
    fichiers[type] = { name: `${type}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(url.split(',')[1], 'base64') };
  }
  await page.close();
}

async function telephone(nom, taille = { width: 390, height: 844 }) {
  const ctx = await nav.newContext({ viewport: taille, locale: 'fr-FR', timezoneId: 'Africa/Douala', acceptDownloads: true, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED/.test(m.text()) && erreurs.push(m.text()));
  let n = 0;
  const t = {
    ctx, page, erreurs, bases: base,
    voir: (texte) => page.getByText(texte).filter({ visible: true }).first().waitFor(),
    absent: async (texte) => assert.equal(await page.getByText(texte).filter({ visible: true }).count(), 0, `« ${texte} » ne doit pas être visible`),
    toucher: (texte, role = 'button', exact = true) => page.getByRole(role, { name: texte, exact }).filter({ visible: true }).first().click(),
    // Le navigateur recule un peu après le toucher.
    retour: async () => { await t.toucher('Retour'); await page.waitForTimeout(300); },
    ecrire: (champ, valeur) => page.getByLabel(champ, { exact: true }).filter({ visible: true }).fill(valeur),
    capture: async (titre, entiere = false) => {
      await page.waitForTimeout(350);
      const f = path.join(SORTIE, `${nom}-${String(++n).padStart(2, '0')}-${titre}.png`);
      if (entiere) {
        const h = await page.evaluate(() => Math.max(...[...document.querySelectorAll('div')].filter((d) => d.offsetParent && d.scrollHeight > d.clientHeight + 4 && getComputedStyle(d).overflowY === 'auto').map((d) => d.scrollHeight), innerHeight));
        await page.setViewportSize({ width: taille.width, height: h + 160 });
        await page.waitForTimeout(150);
      }
      await page.screenshot({ path: f });
      if (entiere) await page.setViewportSize(taille);
    },
    photo: async (type) => {
      const attente = page.waitForEvent('filechooser');
      await t.toucher('Galerie');
      await (await attente).setFiles(fichiers[type]);
      await page.getByLabel(type === 'photo' ? "Aperçu : Photo de l'élève" : 'Aperçu : Bulletin du premier trimestre').filter({ visible: true }).waitFor();
    },
    base: () => page.evaluate(() => JSON.parse(localStorage.getItem('demo:base'))),
    images: () => page.evaluate(() => new Promise((ok) => {
      const d = indexedDB.open('jeu-concours', 1);
      d.onsuccess = () => {
        const s = d.result.transaction('images').objectStore('images');
        const cles = s.getAllKeys(), vals = s.getAll();
        vals.onsuccess = async () => ok(await Promise.all(cles.result.map(async (c, i) => { const b = await createImageBitmap(vals.result[i]); return { cle: c, octets: vals.result[i].size, type: vals.result[i].type, l: b.width, h: b.height }; })));
      };
    })),
    inscrire: async (e, { ecole = true, classe = true } = {}) => {
      await t.photo('photo');
      await t.photo('bulletin');
      await t.ecrire('Nom', e.nom);
      await t.ecrire('Prénom', e.prenom);
      if (ecole) await t.ecrire('Établissement', e.ecole ?? 'Collège Essai');
      if (classe) await t.toucher(e.classe ?? '5e', 'radio');
      await t.ecrire('Numéro WhatsApp', '6 00 00 00 11');
      for (const b of await page.getByRole('button', { name: 'Même numéro' }).filter({ visible: true }).all()) await b.click();
      await t.toucher("Le tuteur est d'accord", 'checkbox');
      await t.toucher('Inscrire');
    },
    organisateur: async () => {
      await page.goto(base);
      await t.toucher('Organisateur');
      await t.ecrire('E-mail', 'demo@exemple.cm');
      await t.ecrire('Mot de passe', 'demo2026');
      await t.toucher('Se connecter');
      await t.voir('Tableau de bord');
    },
    ouvrirCandidat: async (nomComplet) => {
      await t.toucher('Candidats');
      await t.ecrire('Rechercher', nomComplet);
      await t.toucher(nomComplet);
      await t.voir('Moyenne lue sur le bulletin (facultatif)');
    },
  };
  await page.goto(base);
  await t.voir('Élèves sur ce téléphone');
  return t;
}

const scenes = {
  async enseignant() {
    const t = await telephone('enseignant');
    await t.capture('accueil', true);
    await t.toucher("J'inscris mes élèves");
    await t.ecrire('Ton nom', 'Mme Essai');
    await t.ecrire('Ton établissement', 'Collège Essai');
    await t.ecrire('Ton numéro WhatsApp', '600000022');
    await t.capture('presentation');
    await t.toucher('Continuer');
    await t.voir('Aucun élève pour le moment');
    await t.toucher('Inscrire un élève');
    await t.page.getByLabel('Établissement', { exact: true }).waitFor();
    assert.equal(await t.page.getByLabel('Établissement', { exact: true }).inputValue(), 'Collège Essai');
    await t.toucher('Inscrire');
    await t.voir('Il reste 9 choses');
    await t.capture('erreurs', true);
    await t.inscrire({ prenom: 'Alpha', nom: 'Essai-Un', classe: '4e' }, { ecole: false });
    await t.voir('Carte de candidat');
    await t.capture('carte', true);
    for (const [prenom, nom] of [['Bravo', 'Essai-Deux'], ['Charlie', 'Essai-Trois']]) {
      await t.toucher('Inscrire un autre élève');
      await t.page.getByRole('radio', { name: '4e', exact: true, checked: true }).filter({ visible: true }).waitFor();
      await t.inscrire({ prenom, nom }, { ecole: false, classe: false });
      await t.page.getByText(prenom, { exact: true }).filter({ visible: true }).first().waitFor();
    }
    const [telecharge] = await Promise.all([t.page.waitForEvent('download'), t.toucher('Enregistrer la carte')]);
    await telecharge.saveAs(path.join(SORTIE, 'enseignant-carte-enregistree.png'));
    await t.toucher("D'accord");
    const [wa] = await Promise.all([t.ctx.waitForEvent('page'), t.toucher('Envoyer sur WhatsApp')]);
    assert.match(decodeURIComponent(wa.url()), /wa\.me\/\?text=.*Charlie|chrome-error|api\.whatsapp/s);
    await wa.close();
    await t.toucher('Accueil');
    await t.toucher("J'inscris mes élèves");
    await t.voir('3 élèves');
    await t.capture('liste', true);
    const b = await t.base();
    const mes = b.candidats.filter((c) => c.enseignant?.nom === 'Mme Essai');
    assert.equal(mes.length, 3);
    assert.ok(mes.every((c) => c.whatsapp === '+237600000011' && c.tuteur === '+237600000011' && c.classe === '4e' && /^\d{8}$/.test(c.code)));
    const im = await t.images();
    assert.equal(im.filter((i) => i.cle.startsWith('local-') && !i.cle.endsWith('vignette')).length, 0, 'photo et bulletin effacés du téléphone');
    for (const i of im.filter((x) => x.cle.startsWith('serveur-'))) {
      const [max, cote] = i.cle.endsWith('photo') ? [150, 800] : i.cle.endsWith('bulletin') ? [500, 1600] : [40, 240];
      assert.ok(i.type === 'image/jpeg' && i.octets <= max * 1024 && Math.max(i.l, i.h) <= cote, JSON.stringify(i));
    }
    // Doublon
    await t.toucher('Inscrire un élève');
    await t.inscrire({ prenom: 'alpha', nom: 'ESSAI UN' }, { ecole: false, classe: false });
    await t.voir('Cet élève semble déjà inscrit');
    await t.capture('doublon');
    await t.toucher("C'est un autre élève");
    await t.voir('Carte de candidat');
    return t;
  },

  async partage() {
    const t = await telephone('partage', { width: 360, height: 640 });
    const eleves = [['Delta', 'Essai-A', '6e'], ['Echo', 'Essai-B', 'CM2'], ['Foxtrot', 'Essai-C', 'Tle']];
    for (const [i, [prenom, nom, classe]] of eleves.entries()) {
      if (i) await t.toucher('Inscrire un autre élève');
      else { await t.toucher("Je m'inscris"); await t.capture('page-inscription', true); }
      await t.inscrire({ prenom, nom, classe });
      await t.page.getByText(prenom, { exact: true }).filter({ visible: true }).first().waitFor();
    }
    await t.organisateur();
    for (const [prenom, nom] of eleves) {
      await t.ouvrirCandidat(`${prenom} ${nom}`);
      await t.toucher('Valider le dossier');
      await t.voir('Garder la moyenne');
      await t.retour(); await t.retour();
    }
    await t.page.goto(base);
    await t.toucher('Delta, 6e');
    await t.voir('Le quiz ouvre dans');
    await t.absent('6 00 00 00 11');
    await t.capture('compte-a-rebours', true);
    await t.page.goto(`${base}/organisateur/reglages`);
    await t.toucher('Ouvrir le quiz maintenant');
    await t.capture('reglages', true);
    // Une minute de moins, car l'heure s'écrit sans les secondes.
    await t.toucher('Enregistrer');
    await t.voir('Élèves sur ce téléphone').catch(() => undefined);
    await t.page.goto(base);
    for (const [i, [prenom, , classe]] of eleves.entries()) {
      await t.toucher(`${prenom}, ${classe}`);
      await t.voir("C'est bien toi ?");
      if (!i) await t.capture('cest-bien-toi');
      await t.toucher('Oui, je commence');
      await t.voir('Question 1 sur 20');
      for (let q = 1; q <= 20; q++) {
        await t.voir(`Question ${q} sur 20`);
        const choix = t.page.getByRole('radio').filter({ visible: true });
        assert.equal(await choix.count(), 4);
        await choix.nth(q % 4).click();
        if (!i && q === 3) await t.capture('question');
        if (!i && q === 7) {
          // Coupure : la page est fermée, le temps continue, on reprend à la bonne question.
          await t.toucher('Suivant');
          const avant = await t.page.getByLabel(/Temps restant/).filter({ visible: true }).getAttribute('aria-label');
          await t.page.goto(base);
          await t.page.waitForTimeout(1500);
          await t.toucher(`${prenom}, ${classe}`);
          await t.toucher('Oui, je reprends');
          await t.voir('Question 8 sur 20');
          assert.ok((await t.page.getByLabel(/Temps restant/).filter({ visible: true }).getAttribute('aria-label')) < avant, 'le temps doit continuer');
          continue;
        }
        await t.toucher(q === 20 ? 'Terminer' : 'Suivant');
      }
      await t.voir(`Bravo ${prenom} !`);
      if (!i) await t.capture('fini');
      await t.toucher('Accueil');
    }
    await t.toucher('Delta, 6e');
    await t.voir('Le quiz est terminé.');
    await t.page.goto(`${base}/organisateur/reglages`);
    await t.toucher('Résultats publiés', 'checkbox');
    await t.toucher('Enregistrer');
    await t.toucher('Publier');
    await t.page.waitForTimeout(500);
    await t.page.goto(base);
    await t.toucher('Delta, 6e');
    await t.voir(/Rang : \d+ sur/);
    await t.capture('resultat', true);
    await t.toucher('Voir les résultats');
    await t.toucher('Collège', 'radio');
    await t.voir('Delta E.');
    await t.capture('classement', true);
    return t;
  },

  async reseau() {
    const t = await telephone('reseau');
    await t.toucher("Je m'inscris");
    await t.page.getByLabel('Prénom').waitFor();
    // Tout le code de la page est chargé avant la coupure, comme dans l'APK.
    await t.page.evaluate(async () => { for (const s of document.scripts) if (s.src) await fetch(s.src); });
    await t.ctx.setOffline(true);
    await t.inscrire({ prenom: 'Golf', nom: 'Essai-Reseau' });
    await t.voir('Dossier à envoyer');
    await t.capture('a-envoyer', true);
    await t.toucher('Accueil');
    await t.voir('Pas de réseau.');
    await t.voir('À envoyer');
    await t.capture('accueil-sans-reseau', true);
    assert.equal((await t.base()).candidats.length, 30);
    await t.ctx.setOffline(false);
    await t.voir('En attente');
    await t.absent('À envoyer');
    assert.equal((await t.base()).candidats.length, 31);
    await t.toucher('Golf, 5e');
    await t.toucher('Voir la carte');
    await t.voir(/^\d{4} \d{4}$/);
    await t.capture('code-arrive', true);
    // Retrouver un élève avec son code, puis 5 codes faux.
    await t.page.goto(base);
    await t.toucher("J'ai déjà un code");
    await t.ecrire('Code à 8 chiffres', '48291373');
    await t.toucher('Retrouver');
    await t.voir('Mireille');
    await t.page.goto(`${base}/code`);
    for (let i = 0; i < 5; i++) { await t.ecrire('Code à 8 chiffres', `0000000${i}`); await t.toucher('Retrouver'); await t.page.waitForTimeout(150); }
    await t.voir('Trop de codes faux.');
    await t.capture('codes-faux');
    for (const [lien, texte] of [['reglement', 'EXEMPLE'], ['confidentialite', '3 mois après les résultats']]) {
      await t.page.goto(`${base}/${lien}`);
      await t.voir(new RegExp(texte));
      await t.capture(lien, true);
    }
    return t;
  },

  async organisateur() {
    const t = await telephone('organisateur');
    await t.toucher("Je m'inscris");
    for (const [i, prenom] of ['Hotel', 'India', 'Juliet'].entries()) {
      if (i) await t.toucher('Inscrire un autre élève');
      await t.inscrire({ prenom, nom: 'Essai-Orga', classe: '3e' });
      await t.page.getByText(prenom, { exact: true }).filter({ visible: true }).first().waitFor();
    }
    await t.organisateur();
    await t.capture('tableau', true);
    await t.toucher('Candidats');
    await t.page.waitForTimeout(400);
    await t.capture('candidats');
    await t.toucher('Plus de filtres');
    await t.toucher('Mme Exemple-Fouda', 'radio');
    await t.capture('filtres');
    await t.retour();

    await t.ouvrirCandidat('Hotel Essai-Orga');
    await t.capture('fiche', true);
    await t.toucher('Bulletin en plein écran');
    await t.toucher('Plus grand'); await t.toucher('Plus grand');
    await t.capture('bulletin-zoom');
    await t.toucher('Fermer');
    await t.ecrire('Moyenne lue sur le bulletin (facultatif)', '14,5');
    await t.toucher('Valider le dossier');
    await t.voir('Garder la moyenne');
    await t.retour(); await t.retour();

    await t.ouvrirCandidat('India Essai-Orga');
    await t.toucher('Demander une correction');
    await t.toucher('Bulletin', 'checkbox');
    await t.ecrire("Motif pour l'élève", 'Le bulletin est flou');
    await t.capture('correction', true);
    await t.toucher('Envoyer la demande');
    await t.voir('Motif : Le bulletin est flou');
    await t.retour(); await t.retour();

    await t.ouvrirCandidat('Juliet Essai-Orga');
    await t.toucher('Refuser');
    await t.toucher('Refuser le dossier');
    await t.voir('Refusé');
    await t.retour(); await t.retour();

    const [csv] = await Promise.all([t.page.waitForEvent('download'), t.toucher('Candidats pour Excel')]);
    const contenu = fs.readFileSync(await csv.path(), 'utf8');
    assert.ok(contenu.startsWith('\uFEFFCode;Nom;Prénom') && contenu.includes('14,5') && contenu.split('\r\n').length === 35);

    await t.toucher('Questions du quiz');
    await t.voir('22 questions');
    await t.capture('questions');
    const attente = t.page.waitForEvent('filechooser');
    await t.toucher('Importer un CSV');
    await (await attente).setFiles({ name: 'q.csv', mimeType: 'text/csv', buffer: Buffer.from('Niveau;Question;a;b;c;d;bonne\r\nprimaire;Été ou hiver ?;1;2;3;4;2\r\nfaux;x;1;2;3;4;1', 'latin1') });
    await t.voir('Ajouter 1 question ?');
    await t.capture('import');
    await t.toucher('Ajouter');
    await t.toucher("D'accord");
    await t.voir('23 questions');
    await t.toucher('Ajouter une question');
    await t.page.getByLabel('Choix 1', { exact: true }).waitFor();
    await t.capture('nouvelle-question');

    // L'élève corrige : seul le bulletin est rouvert.
    await t.page.goto(base);
    await t.voir('Refusé');
    await t.capture('accueil-statuts', true);
    await t.toucher('India, 3e');
    await t.voir('Le bulletin est flou');
    await t.toucher('Corriger');
    assert.equal(await t.page.getByLabel('Prénom').filter({ visible: true }).count(), 0);
    await t.photo('bulletin');
    await t.capture('corriger');
    await t.toucher('Envoyer la correction');
    await t.voir('Le dossier est bien arrivé.');
    const b = await t.base();
    assert.deepEqual(['Hotel', 'India', 'Juliet'].map((p) => b.candidats.find((c) => c.prenom === p).statut), ['valide', 'en_attente', 'refuse']);
    assert.equal(b.candidats.find((c) => c.prenom === 'Hotel').moyenne, 14.5);
    return t;
  },

  cours: () => require('./cours.cjs')(telephone),
};

(async () => {
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${serveur.address().port}`;
  nav = await chromium.launch();
  await fabriquer();
  const choix = process.argv.slice(2);
  const noms = Object.keys(scenes).filter((n) => !choix.length || choix.includes(n));
  const r = await Promise.allSettled(noms.map(async (n) => {
    const debut = Date.now();
    const t = await scenes[n]().catch(async (e) => {
      for (const c of nav.contexts()) for (const p of c.pages()) await p.screenshot({ path: path.join(SORTIE, `ECHEC-${n}-${nav.contexts().indexOf(c)}.png`) }).catch(() => undefined);
      throw e;
    });
    assert.deepEqual(t.erreurs, [], 'aucune erreur dans la console');
    return Math.round((Date.now() - debut) / 1000);
  }));
  r.forEach((x, i) => console.log(x.status === 'fulfilled' ? `OK     ${noms[i]} (${x.value} s)` : `ECHEC  ${noms[i]}\n${x.reason.stack}`));
  await nav.close();
  serveur.close();
  process.exit(r.every((x) => x.status === 'fulfilled') ? 0 : 1);
})();
