import { ASSIDUITES, PRESENCES, lignes, suivisDe, CLASSES, type Cours } from './cours';
import { jourCourt } from './dates';

const entreGuillemets = (t: string) => (/[";\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);

/** Un texte tapé ne doit jamais devenir une formule dans Excel. */
const texteSur = (t: string) => entreGuillemets(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t);

/** Garde le « + » et les zéros du début dans Excel. */
const texteForce = (t: string) => (t ? `"=""${t.replace(/[^\d+]/g, '')}"""` : '');

const nombre = (n: number | null) => (n === null ? '' : String(n).replace('.', ','));

const fichier = (l: string[][]) => '\uFEFF' + l.map((x) => x.join(';')).join('\r\n') + '\r\n';

const parClasse = (c: Cours) => lignes(c).sort((a, b) => CLASSES.indexOf(a.eleve.classe) - CLASSES.indexOf(b.eleve.classe));

/** Une ligne par élève, avec ses totaux. */
export function csvEleves(c: Cours, retenus: string[]): string {
  return fichier([
    ['Nom et prénom', 'Classe', 'Établissement', 'Sexe', 'Tuteur', 'Jours de cours', 'Présent', 'Retard', 'Absent', 'Non noté', 'Présence (%)', 'Assiduité (1 à 3)', 'Moyenne des notes', 'Retenu'],
    ...parClasse(c).map(({ eleve: e, resume: r }) => [
      texteSur(e.nom), e.classe, texteSur(e.etablissement), e.sexe ?? '', texteForce(e.tuteur),
      ...[r.jours, r.presents, r.retards, r.absents, r.nonNotes, r.taux, r.assiduite, r.moyenne].map(nombre), retenus.includes(e.id) ? 'Oui' : '',
    ]),
  ]);
}

/** Une ligne par élève et par jour. */
export function csvJours(c: Cours): string {
  return fichier([
    ['Jour', 'Nom et prénom', 'Classe', 'Présence', 'Assiduité', 'Note sur 20', 'Remarque', 'Enseignant'],
    ...parClasse(c).flatMap(({ eleve: e }) => Object.entries(suivisDe(c, e)).sort(([a], [b]) => a.localeCompare(b)).map(([jour, s]) => [
      jourCourt(jour), texteSur(e.nom), e.classe, PRESENCES.find((p) => p.cle === s.presence)?.nom ?? '',
      ASSIDUITES.find((a) => a.cle === s.assiduite)?.nom ?? '', nombre(s.note), texteSur(s.remarque), texteSur(s.par),
    ])),
  ]);
}
