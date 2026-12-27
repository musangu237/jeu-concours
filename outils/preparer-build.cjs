// Joué par EAS avant la compilation (« eas-build-post-install »).
// Prépare des téléchargements fiables : la copie de Maven Central, et plusieurs essais par fichier.
const fs = require('fs');
const path = require('path');

if (process.env.EAS_BUILD === 'true') {
  const gradle = path.join(process.env.HOME, '.gradle');
  fs.mkdirSync(path.join(gradle, 'init.d'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'depot-miroir.gradle'), path.join(gradle, 'init.d', 'depot-miroir.gradle'));
  fs.appendFileSync(path.join(gradle, 'gradle.properties'), `
systemProp.org.gradle.internal.repository.max.retries=8
systemProp.org.gradle.internal.repository.initial.backoff=1000
systemProp.org.gradle.internal.http.connectionTimeout=60000
systemProp.org.gradle.internal.http.socketTimeout=120000
`);
  console.log('Téléchargements préparés.');
}
