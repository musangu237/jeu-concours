// Joué par EAS avant la compilation (« eas-build-post-install »).
// Attend que les serveurs de téléchargement d'Android répondent, au lieu de perdre un build pendant une panne.
const fs = require('fs');
const path = require('path');

const P = 'org.gradle.toolchains.foojay-resolver-convention';
const ADRESSES = [
  `https://plugins.gradle.org/m2/${P.replaceAll('.', '/')}/${P}.gradle.plugin/1.0.0/${P}.gradle.plugin-1.0.0.pom`,
  'https://repo.maven.apache.org/maven2/junit/junit/4.13.2/junit-4.13.2.pom',
  'https://dl.google.com/dl/android/maven2/master-index.xml',
];
const DUREE = 20 * 60_000;
const PAUSE = 15_000;

/** Chaque téléchargement raté est retenté, sans toucher aux réglages de mémoire d'Expo. */
const REGLAGES = `
systemProp.org.gradle.internal.repository.max.retries=8
systemProp.org.gradle.internal.repository.initial.backoff=1000
systemProp.org.gradle.internal.http.connectionTimeout=60000
systemProp.org.gradle.internal.http.socketTimeout=120000
`;

async function essayer(url) {
  const debut = Date.now();
  let etat;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    await r.arrayBuffer();
    etat = r.status;
  } catch (e) {
    etat = e.cause?.code ?? e.name;
  }
  return { ok: etat === 200, texte: `${new URL(url).hostname} ${etat} ${Date.now() - debut} ms` };
}

(async () => {
  if (process.env.EAS_BUILD === 'true') {
    const dossier = path.join(process.env.HOME, '.gradle');
    fs.mkdirSync(dossier, { recursive: true });
    fs.appendFileSync(path.join(dossier, 'gradle.properties'), REGLAGES);
  }
  const fin = Date.now() + DUREE;
  for (let suite = 0; ; ) {
    const r = await Promise.all(ADRESSES.map(essayer));
    console.log(new Date().toISOString(), r.map((x) => x.texte).join(' | '));
    suite = r.every((x) => x.ok) ? suite + 1 : 0;
    // Trois réponses de suite : la panne est passée.
    if (suite === 3) return console.log('Les serveurs répondent.');
    if (Date.now() > fin) throw new Error('Les serveurs de téléchargement ne répondent pas. Relancer plus tard.');
    await new Promise((ok) => setTimeout(ok, suite ? 2000 : PAUSE));
  }
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
