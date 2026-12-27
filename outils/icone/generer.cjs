// Dessine l'icône (une médaille sur un cahier) et l'exporte en PNG.
// Usage : node outils/icone/generer.cjs   (demande Playwright)
const { chromium } = require('playwright');
const path = require('path');
const cahier = (mono) => `
  <g transform="rotate(-6 512 512)">
    <rect x="262" y="212" width="500" height="600" rx="52" fill="${mono ? 'none' : '#FFFFFF'}" ${mono ? 'stroke="#000" stroke-width="40"' : ''}/>
    ${mono ? '' : '<path d="M262 264a52 52 0 0 1 52-52h52v600h-52a52 52 0 0 1-52-52z" fill="#CFF5F1"/>'}
    ${[330, 430, 530, 630].map((y) => `<rect x="222" y="${y}" width="92" height="36" rx="18" fill="${mono ? '#000' : '#14224A'}"/>`).join('')}
    ${[310, 374].map((y, i) => `<rect x="420" y="${y}" width="${i ? 180 : 270}" height="26" rx="13" fill="${mono ? '#000' : '#B9C3DD'}"/>`).join('')}
  </g>`;
const medaille = (mono) => `
  <path d="M520 420l84 190h120l-104-190z" fill="${mono ? '#000' : '#E8505B'}"/>
  <path d="M800 420l-84 190H596l104-190z" fill="${mono ? '#000' : '#14224A'}"/>
  <circle cx="660" cy="690" r="142" fill="${mono ? '#000' : '#FFC93C'}" stroke="${mono ? '#fff' : '#fff'}" stroke-width="${mono ? 0 : 20}"/>
  <path d="M660 596l28 60 66 8-49 45 13 65-58-32-58 32 13-65-49-45 66-8z" fill="${mono ? '#fff' : '#FFF'}"/>`;
const svg = (fond, mono, echelle) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%">
  ${fond ? `<rect width="1024" height="1024" fill="${fond}"/>` : ''}
  <g transform="translate(512 512) scale(${echelle}) translate(-512 -512)">${cahier(mono)}${medaille(mono)}</g></svg>`;
(async () => {
  const nav = await chromium.launch();
  const sortie = [
    ['icon.png', 1024, svg('#2DD4C5', false, 1.02)],
    ['icon-admin.png', 1024, svg('#FFC93C', false, 1.02).replaceAll('fill="#FFC93C" stroke', 'fill="#0B8F87" stroke')],
    ['android-icon-admin.png', 1024, svg(false, false, 0.72).replaceAll('#FFC93C', '#0B8F87')],
    ['favicon.png', 96, svg('#2DD4C5', false, 1.1)],
    ['splash-icon.png', 512, svg(false, false, 1.2)],
    ['android-icon-foreground.png', 1024, svg(false, false, 0.72)],
    ['android-icon-monochrome.png', 1024, svg(false, true, 0.72).replaceAll('fill="#fff"', 'fill="#fff"')],
  ];
  for (const [nom, taille, dessin] of sortie) {
    const page = await nav.newPage({ viewport: { width: taille, height: taille } });
    await page.setContent(`<style>*{margin:0}svg{display:block}</style>${dessin}`);
    await page.screenshot({ path: path.join(__dirname, '../../assets/images', nom), omitBackground: true });
    await page.close();
  }
  await nav.close();
})();
