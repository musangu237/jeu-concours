import type { Niveau, Question } from '@/domaine/types';

// Questions d'exemple : la bonne réponse est toujours écrite en premier ici, puis déplacée.
type Brute = [texte: string, bonne: string, b: string, c: string, d: string];

const PRIMAIRE: Brute[] = [
  ['Combien font 7 x 8 ?', '56', '54', '48', '63'],
  ['Combien font 125 + 75 ?', '200', '190', '210', '175'],
  ['Combien font 81 divisé par 9 ?', '9', '8', '7', '11'],
  ['Combien de minutes y a-t-il dans une heure ?', '60', '100', '30', '90'],
  ['Combien de centimètres y a-t-il dans un mètre ?', '100', '10', '1 000', '50'],
  ['Combien de côtés a un triangle ?', '3', '4', '5', '6'],
  ["Quelle est la moitié de 50 ?", '25', '20', '30', '15'],
  ['Quelle est la capitale du Cameroun ?', 'Yaoundé', 'Douala', 'Garoua', 'Bafoussam'],
  ['Combien de régions compte le Cameroun ?', '10', '8', '12', '15'],
  ['Quelles sont les couleurs du drapeau du Cameroun ?', 'Vert, rouge, jaune', 'Bleu, blanc, rouge', 'Vert, blanc, rouge', 'Noir, jaune, vert'],
  ['Quelle est la plus haute montagne du Cameroun ?', 'Le mont Cameroun', 'Le mont Kupé', 'Le mont Manengouba', 'Le mont Oku'],
  ['Quel est le pluriel de « cheval » ?', 'Chevaux', 'Chevals', 'Chevales', 'Chevaus'],
  ['Quel est le féminin de « acteur » ?', 'Actrice', 'Acteuse', 'Acteure', 'Actoresse'],
  ['Dans « Le chat mange », quel est le verbe ?', 'Mange', 'Chat', 'Le', 'Aucun'],
  ['Quel est le contraire de « grand » ?', 'Petit', 'Gros', 'Haut', 'Large'],
  ['Quel animal produit le miel ?', "L'abeille", 'La fourmi', 'La mouche', 'Le papillon'],
  ['Quel organe pompe le sang dans le corps ?', 'Le cœur', 'Le foie', 'Le poumon', "L'estomac"],
  ['Quelle planète habitons-nous ?', 'La Terre', 'Mars', 'Vénus', 'Jupiter'],
  ["Comment s'appelle le petit de la vache ?", 'Le veau', "L'agneau", 'Le poulain', 'Le chevreau'],
  ['À quelle température la glace fond-elle ?', '0 °C', '10 °C', '100 °C', '37 °C'],
  ['Combien de jours y a-t-il dans une année bissextile ?', '366', '365', '364', '360'],
  ['Comment dit-on « livre » en anglais ?', 'Book', 'Pen', 'Table', 'School'],
];

const COLLEGE: Brute[] = [
  ['Combien font (-3) x (-4) ?', '12', '-12', '7', '-7'],
  ['Quel est le résultat de 2³ ?', '8', '6', '9', '5'],
  ['Si x + 5 = 12, que vaut x ?', '7', '17', '5', '8'],
  ["Quelle est la somme des angles d'un triangle ?", '180°', '90°', '360°', '270°'],
  ['Quelle est la racine carrée de 144 ?', '12', '14', '11', '72'],
  ["Quelle est l'aire d'un rectangle de 8 cm sur 5 cm ?", '40 cm²', '26 cm²', '13 cm²', '45 cm²'],
  ['Combien font 25 % de 200 ?', '50', '25', '75', '40'],
  ['Quel nombre est premier ?', '17', '15', '21', '27'],
  ["Quelle est la formule chimique de l'eau ?", 'H₂O', 'CO₂', 'O₂', 'NaCl'],
  ["Quel gaz les plantes prennent-elles dans l'air pour la photosynthèse ?", 'Le dioxyde de carbone', "L'hélium", 'Le méthane', "L'hydrogène"],
  ["Quelle est l'unité de la force ?", 'Le newton', 'Le watt', 'Le volt', 'Le joule'],
  ["Avec quel appareil mesure-t-on l'intensité du courant ?", "L'ampèremètre", 'Le thermomètre', 'Le baromètre', 'La balance'],
  ['En quelle année le Cameroun oriental est-il devenu indépendant ?', '1960', '1945', '1972', '1984'],
  ['Qui fut le premier président de la République du Cameroun ?', 'Ahmadou Ahidjo', 'Paul Biya', 'Ruben Um Nyobè', 'John Ngu Foncha'],
  ['Quel est le plus long fleuve du Cameroun ?', 'La Sanaga', 'Le Wouri', 'Le Nyong', 'Le Ntem'],
  ['Quel est le plus grand continent ?', "L'Asie", "L'Afrique", "L'Europe", "L'Océanie"],
  ['Quel océan borde le Cameroun ?', "L'océan Atlantique", "L'océan Indien", "L'océan Pacifique", "L'océan Arctique"],
  ['Quel est le participe passé du verbe « prendre » ?', 'Pris', 'Prendu', 'Prit', 'Prené'],
  ['Dans « Il court vite », quelle est la nature du mot « vite » ?', 'Un adverbe', 'Un adjectif', 'Un nom', 'Un verbe'],
  ['Qui a écrit le roman « Une vie de boy » ?', 'Ferdinand Oyono', 'Mongo Beti', 'Camara Laye', 'Victor Hugo'],
  ["Quel est le prétérit du verbe anglais « to go » ?", 'Went', 'Goed', 'Gone', 'Goes'],
  ['Combien de chromosomes possède une cellule humaine ordinaire ?', '46', '23', '48', '44'],
];

const LYCEE: Brute[] = [
  ['Quelle est la dérivée de x² ?', '2x', 'x', '2', 'x³/3'],
  ['Que vaut log₁₀(1 000) ?', '3', '10', '100', '2'],
  ['Quelles sont les solutions de x² - 5x + 6 = 0 ?', '2 et 3', '1 et 6', '-2 et -3', '-1 et 6'],
  ['Que vaut sin(30°) ?', '1/2', '√3/2', '1', '√2/2'],
  ['Que vaut cos(0) ?', '1', '0', '-1', '1/2'],
  ['Une suite arithmétique a pour premier terme 2 et pour raison 3. Quel est son 5e terme ?', '14', '15', '17', '11'],
  ["Quelle est la probabilité d'obtenir un 6 avec un dé équilibré ?", '1/6', '1/2', '1/3', '1/12'],
  ['Quelle loi relie la tension, la résistance et le courant ?', "La loi d'Ohm", 'La loi de Newton', 'La loi de Hooke', 'La loi de Coulomb'],
  ["Quel est le symbole chimique de l'or ?", 'Au', 'Ag', 'Or', 'Fe'],
  ['Quel est le numéro atomique du carbone ?', '6', '12', '8', '14'],
  ["Quel est le pH d'une solution neutre à 25 °C ?", '7', '0', '14', '1'],
  ['Quelle est environ la vitesse de la lumière dans le vide ?', '300 000 km/s', '340 m/s', '30 000 km/s', '3 000 km/s'],
  ["Dans quel organite la cellule produit-elle la plus grande partie de son énergie ?", 'La mitochondrie', 'Le noyau', 'Le ribosome', 'La vacuole'],
  ["Que signifie le sigle ADN ?", 'Acide désoxyribonucléique', 'Acide dinitrique', 'Azote et dérivés naturels', 'Acide désoxynitrique'],
  ['En quelle année a commencé la Première Guerre mondiale ?', '1914', '1918', '1939', '1905'],
  ["En quelle année l'Organisation de l'unité africaine a-t-elle été créée ?", '1963', '1960', '1975', '2002'],
  ["Dans quelle ville se trouve le siège de l'Union africaine ?", 'Addis-Abeba', 'Nairobi', 'Le Caire', 'Abuja'],
  ['Qui a écrit « Les Misérables » ?', 'Victor Hugo', 'Émile Zola', 'Molière', 'Albert Camus'],
  ["Qui a écrit « Cahier d'un retour au pays natal » ?", 'Aimé Césaire', 'Léopold Sédar Senghor', 'David Diop', 'Birago Diop'],
  ['Quel philosophe a écrit « Je pense, donc je suis » ?', 'René Descartes', 'Platon', 'Emmanuel Kant', 'Jean-Paul Sartre'],
  ['Quelle figure de style trouve-t-on dans « Il est fort comme un lion » ?', 'Une comparaison', 'Une métaphore', 'Une litote', 'Une antithèse'],
  ['Quelle monnaie est utilisée au Cameroun ?', 'Le franc CFA', 'Le naira', 'Le cedi', "L'euro"],
];

export function questionsExemple(): Question[] {
  const faire = (niveau: Niveau, liste: Brute[]) =>
    liste.map(([texte, bonne, ...autres], i): Question => {
      const place = i % 4;
      const choix = [...autres];
      choix.splice(place, 0, bonne);
      return { id: `exemple-${niveau}-${i + 1}`, niveau, texte, choix: choix as Question['choix'], bonne: place };
    });
  return [...faire('primaire', PRIMAIRE), ...faire('college', COLLEGE), ...faire('lycee', LYCEE)];
}
