import { NIVEAUX, STATUTS, type LigneExport, type Niveau, type Question } from './types';
import { ecrireDate } from './dates';
import { normaliser, propre } from './texte';

const entreGuillemets = (t: string) => (/[";\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);

/** Un texte tapé par un élève ne doit jamais devenir une formule dans Excel. */
const texteSur = (t: string) => entreGuillemets(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t);

/** Garde les zéros du début et le « + » dans Excel. */
const texteForce = (t: string) => (t ? `"=""${t.replace(/[^\d+]/g, '')}"""` : '');

const nombre = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','));

const fichier = (lignes: string[][]) => '\uFEFF' + lignes.map((l) => l.join(';')).join('\r\n') + '\r\n';

const nomNiveau = (n: Niveau | null) => NIVEAUX.find((x) => x.cle === n)?.nom ?? '';

export function csvCandidats(lignes: LigneExport[]): string {
  const entete = ['Code', 'Nom', 'Prénom', 'Établissement', 'Classe', 'Niveau', 'Statut', 'Motif', 'Moyenne', 'WhatsApp', 'Téléphone', 'Tuteur', 'Enseignant', 'WhatsApp enseignant', 'Homonyme', 'Inscrit le'];
  return fichier([
    entete,
    ...lignes.map((c) => [
      texteForce(c.code), texteSur(c.nom), texteSur(c.prenom), texteSur(c.etablissement), texteSur(c.classe),
      nomNiveau(c.niveau), STATUTS[c.statut], texteSur(c.motif ?? ''), nombre(c.moyenne),
      texteForce(c.whatsapp), texteForce(c.telephone), texteForce(c.tuteur),
      texteSur(c.enseignantComplet?.nom ?? ''), texteForce(c.enseignantComplet?.whatsapp ?? ''),
      c.homonyme ? 'Oui' : '', ecrireDate(c.inscritLe),
    ]),
  ]);
}

export function csvResultats(lignes: LigneExport[]): string {
  const ordre = (l: LigneExport) => NIVEAUX.findIndex((n) => n.cle === l.niveau) * 1e6 + (l.resultat?.rang ?? 0);
  return fichier([
    ['Niveau', 'Rang', 'Nom', 'Prénom', 'Établissement', 'Classe', 'Score', 'Sur', 'Temps (secondes)', 'Code', 'WhatsApp'],
    ...lignes
      .filter((l) => l.resultat)
      .sort((a, b) => ordre(a) - ordre(b))
      .map((c) => [
        nomNiveau(c.niveau), nombre(c.resultat!.rang), texteSur(c.nom), texteSur(c.prenom), texteSur(c.etablissement),
        texteSur(c.classe), nombre(c.resultat!.score), nombre(c.resultat!.total), nombre(Math.round(c.resultat!.dureeMs / 1000)),
        texteForce(c.code), texteForce(c.whatsapp),
      ]),
  ]);
}

/** Lit un CSV avec guillemets. Le séparateur (; , ou tabulation) est deviné sur la première ligne. */
export function lireCsv(contenu: string): string[][] {
  const t = contenu.replace(/^\uFEFF/, '');
  const premiere = t.split(/\r?\n/, 1)[0];
  const sep = [';', '\t', ','].sort((a, b) => premiere.split(b).length - premiere.split(a).length)[0];
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let champ = '';
  let dedans = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dedans) {
      if (c === '"' && t[i + 1] === '"') { champ += '"'; i++; }
      else if (c === '"') dedans = false;
      else champ += c;
    } else if (c === '"' && champ === '') dedans = true;
    else if (c === sep) { ligne.push(champ); champ = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      ligne.push(champ); lignes.push(ligne); ligne = []; champ = '';
    } else champ += c;
  }
  ligne.push(champ); lignes.push(ligne);
  return lignes.filter((l) => l.some((x) => x.trim()));
}

/** Excel pour Windows enregistre souvent en Windows-1252 : on garde les accents dans les deux cas. */
export function decoderTexte(octets: Uint8Array): string {
  const utf8 = decoderUtf8(octets);
  if (utf8 !== null) return utf8;
  const speciaux: Record<number, string> = { 0x80: '€', 0x85: '…', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x96: '–', 0x97: '—', 0x9c: 'œ', 0x8c: 'Œ' };
  let r = '';
  for (const o of octets) r += speciaux[o] ?? String.fromCharCode(o);
  return r;
}

function decoderUtf8(o: Uint8Array): string | null {
  let r = '';
  for (let i = 0; i < o.length; ) {
    const a = o[i];
    const n = a < 0x80 ? 0 : a >= 0xc2 && a < 0xe0 ? 1 : a >= 0xe0 && a < 0xf0 ? 2 : a >= 0xf0 && a < 0xf5 ? 3 : -1;
    if (n < 0 || i + n >= o.length + (n ? 0 : 1)) return null;
    let code = n === 0 ? a : a & (0x3f >> n);
    for (let k = 1; k <= n; k++) {
      const b = o[i + k];
      if (b === undefined || (b & 0xc0) !== 0x80) return null;
      code = (code << 6) | (b & 0x3f);
    }
    r += String.fromCodePoint(code);
    i += n + 1;
  }
  return r;
}

export const MODELE_QUESTIONS =
  '\uFEFFNiveau;Question;Choix 1;Choix 2;Choix 3;Choix 4;Bonne réponse (1 à 4)\r\nprimaire;Combien font 6 x 7 ?;36;42;48;54;2\r\n';

const NIVEAU_CSV: Record<string, Niveau> = { primaire: 'primaire', college: 'college', lycee: 'lycee' };

export function lireQuestions(contenu: string): { questions: Omit<Question, 'id'>[]; erreurs: string[] } {
  const questions: Omit<Question, 'id'>[] = [];
  const erreurs: string[] = [];
  lireCsv(contenu).forEach((ligne, i) => {
    if (i === 0 && normaliser(ligne[0]) === 'niveau') return;
    const [n, texte, a, b, c, d, bonne] = Array.from({ length: 7 }, (_, k) => propre(ligne[k] ?? ''));
    const q = { niveau: NIVEAU_CSV[normaliser(n)], texte, choix: [a, b, c, d] as Question['choix'], bonne: Number(bonne) - 1 };
    const probleme = !q.niveau ? 'le niveau doit être primaire, collège ou lycée' : verifierQuestion(q);
    if (probleme) erreurs.push(`Ligne ${i + 1} : ${probleme}.`);
    else questions.push(q);
  });
  return { questions, erreurs };
}

export function verifierQuestion(q: Omit<Question, 'id'>): string | null {
  if (!q.texte.trim()) return 'la question est vide';
  if (q.choix.some((c) => !c.trim())) return 'il faut 4 choix';
  if (new Set(q.choix.map((c) => c.trim().toLowerCase())).size < 4) return 'deux choix sont identiques';
  if (!Number.isInteger(q.bonne) || q.bonne < 0 || q.bonne > 3) return 'la bonne réponse doit être un chiffre de 1 à 4';
  return null;
}
