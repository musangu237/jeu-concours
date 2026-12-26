import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { couleurs } from '@/composants/theme';
import { initiales } from '@/domaine/texte';
import type { InfosCarte } from './carte-type';

/** Navigateur : la carte est redessinée puis téléchargée. */
export async function enregistrerCarte(_vue: RefObject<ComponentRef<typeof View> | null>, c: InfosCarte): Promise<string> {
  const toile = document.createElement('canvas');
  toile.width = 900;
  toile.height = 1100;
  const x = toile.getContext('2d')!;
  const texte = (t: string, y: number, taille: number, gras: boolean, couleur: string) => {
    x.fillStyle = couleur;
    let px = taille;
    do x.font = `${px}px ${gras ? 'Lexend_700Bold' : 'Lexend_400Regular'}, sans-serif`;
    while (x.measureText(t).width > 820 && --px > 18);
    x.fillText(t, 450, y);
  };
  x.fillStyle = couleurs.fond;
  x.fillRect(0, 0, 900, 1100);
  x.fillStyle = couleurs.turquoise;
  x.fillRect(0, 0, 900, 190);
  x.textAlign = 'center';
  texte(c.concours, 95, 50, true, couleurs.texte);
  texte('Carte de candidat', 150, 32, false, couleurs.texte);
  x.save();
  x.beginPath();
  x.arc(450, 410, 170, 0, 7);
  x.fillStyle = couleurs.pale;
  x.fill();
  x.clip();
  if (c.vignette) {
    const image = new Image();
    image.src = c.vignette;
    await image.decode();
    x.drawImage(image, 280, 240, 340, 340);
  } else texte(initiales(c.prenom, c.nom), 445, 110, true, couleurs.fonce);
  x.restore();
  texte(c.prenom, 670, 70, true, couleurs.texte);
  texte(`${c.classe} · ${c.etablissement}`, 730, 34, false, couleurs.doux);
  x.fillStyle = couleurs.pale;
  x.fillRect(110, 800, 680, 210);
  texte('Code', 855, 30, false, couleurs.doux);
  texte(c.code, 960, 100, true, couleurs.texte);
  const lien = document.createElement('a');
  lien.href = toile.toDataURL('image/png');
  lien.download = `carte-${c.code.replace(' ', '')}.png`;
  lien.click();
  return 'La carte est dans tes téléchargements.';
}
