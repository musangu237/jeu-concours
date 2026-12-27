import Svg, { Path } from 'react-native-svg';
import { couleurs } from './theme';

const dessins = {
  retour: 'M15 5l-7 7 7 7',
  suite: 'M9 5l7 7-7 7',
  ok: 'M5 12.5l4.5 4.5L19 7.5',
  eleve: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6',
  groupe: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5c.6-3.3 3.2-5.2 6.5-5.2s5.9 1.9 6.5 5.2M16 5a3.3 3.3 0 0 1 0 6.3M18 14.7c1.9.7 3.1 2.4 3.5 4.8',
  code: 'M8 15.5a4 4 0 1 1 3.7-5.5H21v4h-3v3h-3v-3h-3.3A4 4 0 0 1 8 15.5zM8 11.5h.01',
  photo: 'M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  galerie: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3.5 16l5-5 4 4 3-3 5 5M15.5 9h.01',
  enregistrer: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4.5 20h15',
  whatsapp: 'M4 20l1.3-4A8 8 0 1 1 8.3 19L4 20zM9 9c0 3 3 6 6 6l1-1.8-2-1-1 .8c-.9-.4-1.6-1.1-2-2l.8-1-1-2L9 9z',
  appel: 'M6 3.5h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2 4.5 1.5v3c0 1-.9 2-2 2C10.5 20 4 13.5 4 5.5c0-1.1 1-2 2-2z',
  plus: 'M12 5v14M5 12h14',
  moins: 'M5 12h14',
  calendrier: 'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10.5h16M8.5 3.5V8M15.5 3.5V8M9 15l2.2 2.2L15.5 13',
  chrono: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M9.5 2.5h5',
  medaille: 'M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8.5 11L5.5 3h4L12 9l2.5-6h4l-3 8',
  corriger: 'M4 20l1-4L16 5l3 3L8 19l-4 1zM13.5 7.5l3 3',
  poubelle: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13',
  reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  question: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5h.01M12 21.5a9.5 9.5 0 1 0 0-19 9.5 9.5 0 0 0 0 19z',
  jouer: 'M8 5l11 7-11 7V5z',
  fermer: 'M6 6l12 12M18 6L6 18',
  chercher: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.2 16.2L21 21',
  sortie: 'M10 4H5v16h5M14.5 8l4 4-4 4M18 12H9.5',
} as const;

export type NomIcone = keyof typeof dessins;

export function Icone({ nom, taille = 26, couleur = couleurs.texte }: { nom: NomIcone; taille?: number; couleur?: string }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24" fill="none">
      <Path d={dessins[nom]} stroke={couleur} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
