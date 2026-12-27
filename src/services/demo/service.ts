import { appliquer, verifierChangement, type ChangementCours, type Cours } from '@/domaine/cours';
import { jourDe } from '@/domaine/dates';
import { DUREE_QUIZ, NB_QUESTIONS, classer, etatQuiz, inscriptionsPossibles, melanger, niveauDe } from '@/domaine/quiz';
import { cleEleve, initiale, normaliser } from '@/domaine/texte';
import type {
  Candidat, Concours, Correction, Decision, EleveVue, Filtres, ImagesDossier, LigneClassement, LigneExport,
  Niveau, NouveauDossier, Question, Reglages, Resultat, ResumeCandidat, SessionQuiz, TableauDeBord,
} from '@/domaine/types';
import { ErreurService, type DataService } from '../contrat';
import { CODE_COURS, CODE_DEMO, COMPTE_DEMO, baseDepart, completer, type BaseDemo, type CandidatDemo } from './donnees';

const CLE = 'demo:base';
const MAX_CODES_FAUX = 5;
const ATTENTE_CODES = 15 * 60_000;
/** Laisse le temps au dernier envoi d'arriver. */
const MARGE_FIN = 15_000;
const IMAGES = ['photo', 'bulletin', 'vignette'] as const;

export type OutilsDemo = {
  lire(cle: string): Promise<string | null>;
  ecrire(cle: string, valeur: string): Promise<void>;
  images: {
    copier(cle: string, uri: string): Promise<void>;
    adresse(cle: string): Promise<string | null>;
    effacer(cle: string): Promise<void>;
  };
  uuid(): string;
  /** Un code à 8 chiffres vraiment tiré au hasard. */
  tirerCode(): string;
  maintenant(): number;
  enLigne(): Promise<boolean>;
};

const cleImage = (id: string, type: keyof ImagesDossier) => `serveur-${id}-${type}`;

/** Tout reste sur ce téléphone. Les règles sont celles que la base devra suivre en phase 3. */
export class ServiceDemo implements DataService {
  readonly mode = 'demo' as const;
  readonly demonstration = { ...COMPTE_DEMO, code: CODE_DEMO, codeCours: CODE_COURS };
  private base: BaseDemo | null = null;
  private file: Promise<unknown> = Promise.resolve();

  constructor(private o: OutilsDemo) {}

  /** Une opération à la fois : deux inscriptions à la même seconde ne prennent jamais la même place. */
  private seul<T>(action: (b: BaseDemo) => T | Promise<T>, ecrit = true): Promise<T> {
    const suite = this.file.then(async () => {
      if (!this.base) {
        const texte = await this.o.lire(CLE);
        this.base = texte ? completer(JSON.parse(texte) as BaseDemo, this.o.maintenant()) : baseDepart(this.o.maintenant());
        if (!texte) await this.o.ecrire(CLE, JSON.stringify(this.base));
      }
      const r = await action(this.base);
      if (ecrit) await this.o.ecrire(CLE, JSON.stringify(this.base));
      return r;
    });
    this.file = suite.catch(() => undefined);
    return suite;
  }

  private lecture<T>(action: (b: BaseDemo) => T | Promise<T>) {
    return this.seul(action, false);
  }

  private async exigerReseau() {
    if (!(await this.o.enLigne())) throw new ErreurService('reseau', 'Pas de réseau. Réessaie quand il revient.');
  }

  private prises = (b: BaseDemo) => b.candidats.filter((c) => c.statut !== 'refuse').length;

  private trouver(b: BaseDemo, id: string): CandidatDemo {
    const c = b.candidats.find((x) => x.id === id);
    if (!c) throw new ErreurService('introuvable', "Ce dossier n'existe plus.");
    return c;
  }

  private trouverIci(b: BaseDemo, id: string): CandidatDemo {
    if (!b.acces.includes(id)) throw new ErreurService('introuvable', "Cet élève n'est pas sur ce téléphone.");
    return this.trouver(b, id);
  }

  private organisateur(b: BaseDemo) {
    if (!b.connecte) throw new ErreurService('session', "Connecte-toi comme organisateur.");
  }

  // --- Résultats ---

  private noter(b: BaseDemo, c: CandidatDemo, fin: number) {
    const q = c.quiz!;
    q.fin = Math.min(fin, q.debut + DUREE_QUIZ);
    q.score = q.questions.filter(({ id, ordre }) => {
      const question = b.questions.find((x) => x.id === id);
      return question && q.reponses[id] !== undefined && ordre[Number(q.reponses[id])] === question.bonne;
    }).length;
  }

  /** Un quiz jamais terminé compte avec les réponses déjà reçues. */
  private fermerQuizDepasses(b: BaseDemo) {
    for (const c of b.candidats)
      if (c.quiz && c.quiz.fin === null && this.o.maintenant() > c.quiz.debut + DUREE_QUIZ + MARGE_FIN)
        this.noter(b, c, c.quiz.debut + DUREE_QUIZ);
  }

  private resultats(b: BaseDemo): Map<string, Resultat> {
    this.fermerQuizDepasses(b);
    const r = new Map<string, Resultat>();
    for (const niveau of ['primaire', 'college', 'lycee'] as Niveau[]) {
      const courses = b.candidats
        .filter((c) => c.statut === 'valide' && c.quiz?.fin != null && niveauDe(b.reglages.classes, c.classe) === niveau)
        .map((c) => ({ id: c.id, score: c.quiz!.score ?? 0, dureeMs: c.quiz!.fin! - c.quiz!.debut }));
      for (const c of classer(courses))
        r.set(c.id, { score: c.score, total: NB_QUESTIONS, dureeMs: c.dureeMs, rang: c.rang, candidats: courses.length });
    }
    return r;
  }

  // --- Vues ---

  private async vue(b: BaseDemo, c: CandidatDemo, resultats?: Map<string, Resultat>): Promise<EleveVue> {
    const r = b.reglages.resultatsPublies ? (resultats ?? this.resultats(b)).get(c.id) ?? null : null;
    return {
      id: c.id, code: c.code, nom: c.nom, prenom: c.prenom, etablissement: c.etablissement, classe: c.classe,
      statut: c.statut, motif: c.motif, aCorriger: c.aCorriger,
      vignette: c.images ? await this.o.images.adresse(cleImage(c.id, 'vignette')) : null,
      parEnseignant: !!c.enseignant,
      quiz: !c.quiz ? 'a_faire' : c.quiz.fin === null ? 'en_cours' : 'termine',
      resultat: r,
    };
  }

  private async resume(c: CandidatDemo): Promise<ResumeCandidat> {
    return {
      id: c.id, code: c.code, nom: c.nom, prenom: c.prenom, classe: c.classe, etablissement: c.etablissement,
      statut: c.statut, homonyme: c.homonyme, enseignant: c.enseignant?.nom ?? null,
      vignette: c.images ? await this.o.images.adresse(cleImage(c.id, 'vignette')) : null,
    };
  }

  // --- Élève et enseignant ---

  concours(): Promise<Concours> {
    return this.lecture((b) => ({
      ...b.reglages,
      placesRestantes: Math.max(0, b.reglages.places - this.prises(b)),
      heureServeur: new Date(this.o.maintenant()).toISOString(),
    }));
  }

  async dejaInscrit(e: { nom: string; prenom: string; etablissement: string; classe: string }) {
    await this.exigerReseau();
    return this.lecture((b) => b.candidats.some((c) => cleEleve(c) === cleEleve(e)));
  }

  async inscrire(d: NouveauDossier): Promise<EleveVue> {
    await this.exigerReseau();
    return this.seul(async (b) => {
      const existant = b.candidats.find((c) => c.id === d.id);
      if (existant) return this.vue(b, existant);
      if (!d.images.photo || !d.images.bulletin || !d.images.vignette)
        throw new ErreurService('donnees', 'Il manque une photo dans ce dossier.');
      if (!niveauDe(b.reglages.classes, d.identite.classe))
        throw new ErreurService('donnees', "Cette classe n'est plus proposée.");
      if (!inscriptionsPossibles(b.reglages, this.o.maintenant()))
        throw new ErreurService('ferme', 'Les inscriptions sont fermées.');
      if (this.prises(b) >= b.reglages.places) throw new ErreurService('complet', 'Toutes les places sont prises.');
      let code: string;
      do code = this.o.tirerCode();
      while (b.candidats.some((c) => c.code === code));
      for (const type of IMAGES) await this.o.images.copier(cleImage(d.id, type), d.images[type]);
      const c: CandidatDemo = {
        ...d.identite, id: d.id, code, statut: 'en_attente', motif: null, aCorriger: [], enseignant: d.enseignant,
        homonyme: b.candidats.some((x) => cleEleve(x) === cleEleve(d.identite)),
        moyenne: null, inscritLe: new Date(this.o.maintenant()).toISOString(), images: true, quiz: null,
      };
      b.candidats.push(c);
      b.acces.push(c.id);
      return this.vue(b, c);
    });
  }

  mesEleves(): Promise<EleveVue[]> {
    return this.lecture((b) => {
      const r = this.resultats(b);
      return Promise.all(b.candidats.filter((c) => b.acces.includes(c.id)).map((c) => this.vue(b, c, r)));
    });
  }

  async retrouver(code: string): Promise<EleveVue> {
    await this.exigerReseau();
    return this.essayerCode(8, (b) => b.candidats.find((x) => x.code === code), (b, c) => {
      if (!b.acces.includes(c.id)) b.acces.push(c.id);
      return this.vue(b, c);
    });
  }

  private async essayerCode<T, R>(chiffres: number, chercher: (b: BaseDemo) => T | undefined, trouve: (b: BaseDemo, x: T) => R | Promise<R>): Promise<R> {
    // Le compteur de codes faux doit être gardé : on lance donc l'erreur après l'enregistrement.
    const r = await this.seul(async (b): Promise<{ bon: R } | ErreurService> => {
      const attente = b.codesFaux.jusqua - this.o.maintenant();
      if (attente > 0)
        return new ErreurService('attendre', `Trop de codes faux. Réessaie dans ${Math.ceil(attente / 60_000)} min.`);
      const x = chercher(b);
      if (x === undefined) {
        const nombre = b.codesFaux.nombre + 1;
        if (nombre >= MAX_CODES_FAUX) {
          b.codesFaux = { nombre: 0, jusqua: this.o.maintenant() + ATTENTE_CODES };
          return new ErreurService('attendre', 'Trop de codes faux. Réessaie dans 15 min.');
        }
        b.codesFaux = { nombre, jusqua: 0 };
        return new ErreurService('introuvable', `Ce code est faux. Vérifie les ${chiffres} chiffres.`);
      }
      b.codesFaux = { nombre: 0, jusqua: 0 };
      return { bon: await trouve(b, x) };
    });
    if (r instanceof ErreurService) throw r;
    return r.bon;
  }

  // --- Cours de remise à niveau ---

  async rejoindreCours(code: string) {
    await this.exigerReseau();
    return this.essayerCode(6, (b) => (b.codeCours === code ? code : undefined), (b, c) => void (b.accesCours = c));
  }

  private enseignantDesCours(b: BaseDemo) {
    if (b.accesCours !== b.codeCours) throw new ErreurService('acces', "Entre le code des enseignants, donné par l'organisateur.");
  }

  async cours(): Promise<Cours> {
    await this.exigerReseau();
    return this.lecture((b) => {
      this.enseignantDesCours(b);
      return b.cours;
    });
  }

  async enregistrerCours(changements: ChangementCours[]) {
    await this.exigerReseau();
    return this.seul((b) => {
      this.enseignantDesCours(b);
      const refus: { id: string; message: string }[] = [];
      for (const x of changements) {
        const message = verifierChangement(x, b.reglages.classes.map((c) => c.nom), jourDe(this.o.maintenant()));
        if (message) refus.push({ id: x.id, message });
        else b.cours = appliquer(b.cours, x);
      }
      return { refus };
    });
  }

  async corriger(id: string, x: Correction): Promise<EleveVue> {
    await this.exigerReseau();
    return this.seul(async (b) => {
      const c = this.trouverIci(b, id);
      if (c.statut !== 'a_corriger') throw new ErreurService('donnees', "Ce dossier n'est plus à corriger.");
      const permis = {
        nom: ['nom', 'prenom'], ecole: ['etablissement', 'classe'], numeros: ['whatsapp', 'telephone', 'tuteur'],
        photo: ['photo', 'vignette'], bulletin: ['bulletin'],
      } as const;
      // On vérifie tout avant de changer quoi que ce soit.
      const cles = c.aCorriger.flatMap((e) => [...permis[e]] as (keyof Correction)[]);
      if (cles.some((cle) => !x[cle])) throw new ErreurService('donnees', 'La correction est incomplète.');
      for (const cle of cles) {
        if (cle === 'photo' || cle === 'bulletin' || cle === 'vignette') await this.o.images.copier(cleImage(id, cle), x[cle]!);
        else c[cle] = x[cle]!;
      }
      if (cles.includes('photo') || cles.includes('bulletin')) c.images = true;
      c.homonyme = b.candidats.some((y) => y.id !== id && cleEleve(y) === cleEleve(c));
      c.statut = 'en_attente';
      c.motif = null;
      c.aCorriger = [];
      return this.vue(b, c);
    });
  }

  // --- Quiz ---

  async demarrerQuiz(id: string): Promise<SessionQuiz> {
    await this.exigerReseau();
    return this.seul((b) => {
      const c = this.trouverIci(b, id);
      this.fermerQuizDepasses(b);
      if (c.statut !== 'valide') throw new ErreurService('quiz', "Ton dossier n'est pas encore validé.");
      if (c.quiz && (c.quiz.fin !== null || this.o.maintenant() >= c.quiz.debut + DUREE_QUIZ))
        throw new ErreurService('quiz', 'Tu as déjà joué. Il y a un seul essai.');
      if (!c.quiz) {
        if (etatQuiz(b.reglages, this.o.maintenant()) !== 'ouvert') throw new ErreurService('quiz', "Le quiz n'est pas ouvert.");
        const niveau = niveauDe(b.reglages.classes, c.classe);
        const possibles = b.questions.filter((q) => q.niveau === niveau);
        if (possibles.length < NB_QUESTIONS) throw new ErreurService('quiz', "Le quiz n'est pas encore prêt. Préviens l'organisateur.");
        c.quiz = {
          debut: this.o.maintenant(), fin: null, reponses: {}, score: null,
          questions: melanger(possibles).slice(0, NB_QUESTIONS).map((q) => ({ id: q.id, ordre: melanger([0, 1, 2, 3]) })),
        };
      }
      const s = c.quiz;
      return {
        fin: new Date(s.debut + DUREE_QUIZ).toISOString(),
        heureServeur: new Date(this.o.maintenant()).toISOString(),
        reponses: { ...s.reponses },
        questions: s.questions.flatMap(({ id: qid, ordre }) => {
          const q = b.questions.find((x) => x.id === qid);
          return q ? [{ id: qid, texte: q.texte, choix: ordre.map((k, i) => ({ id: String(i), texte: q.choix[k] })) }] : [];
        }),
      };
    });
  }

  private garderReponses(c: CandidatDemo, reponses: Record<string, string>) {
    const q = c.quiz!;
    if (this.o.maintenant() > q.debut + DUREE_QUIZ + MARGE_FIN) return;
    // Une réponse déjà donnée ne change plus.
    for (const { id } of q.questions) if (q.reponses[id] === undefined && reponses[id] !== undefined) q.reponses[id] = reponses[id];
  }

  async enregistrerReponses(id: string, reponses: Record<string, string>) {
    await this.exigerReseau();
    return this.seul((b) => {
      const c = this.trouverIci(b, id);
      if (c.quiz && c.quiz.fin === null) this.garderReponses(c, reponses);
    });
  }

  async terminerQuiz(id: string, reponses: Record<string, string>) {
    await this.exigerReseau();
    return this.seul((b) => {
      const c = this.trouverIci(b, id);
      if (!c.quiz || c.quiz.fin !== null) return;
      this.garderReponses(c, reponses);
      this.noter(b, c, this.o.maintenant());
    });
  }

  classement(niveau: Niveau): Promise<LigneClassement[]> {
    return this.lecture((b) => {
      if (!b.reglages.resultatsPublies) return [];
      const r = this.resultats(b);
      return b.candidats
        .filter((c) => r.has(c.id) && niveauDe(b.reglages.classes, c.classe) === niveau)
        .map((c): LigneClassement => {
          const { rang, score, total, dureeMs } = r.get(c.id)!;
          return { rang, score, total, dureeMs, prenom: c.prenom, initiale: initiale(c.nom), etablissement: c.etablissement };
        })
        .sort((x, y) => x.rang - y.rang || x.prenom.localeCompare(y.prenom));
    });
  }

  // --- Organisateur ---

  connecter(email: string, motDePasse: string) {
    return this.seul((b) => {
      if (email.trim().toLowerCase() !== COMPTE_DEMO.email || motDePasse !== COMPTE_DEMO.motDePasse)
        throw new ErreurService('identifiants', 'E-mail ou mot de passe faux.');
      b.connecte = true;
    });
  }

  deconnecter() {
    return this.seul((b) => void (b.connecte = false));
  }

  estConnecte() {
    return this.lecture((b) => b.connecte);
  }

  private admin<T>(action: (b: BaseDemo) => T | Promise<T>, ecrit = true) {
    return this.seul((b) => {
      this.organisateur(b);
      return action(b);
    }, ecrit);
  }

  tableauDeBord(): Promise<TableauDeBord> {
    return this.admin((b) => {
      const n = (niveau: Niveau) => b.questions.filter((q) => q.niveau === niveau).length;
      return {
        inscrits: b.candidats.length,
        aVerifier: b.candidats.filter((c) => c.statut === 'en_attente').length,
        valides: b.candidats.filter((c) => c.statut === 'valide').length,
        placesRestantes: Math.max(0, b.reglages.places - this.prises(b)),
        questions: { primaire: n('primaire'), college: n('college'), lycee: n('lycee') },
      };
    }, false);
  }

  candidats(f: Filtres, debut: number, nombre: number) {
    return this.admin(async (b) => {
      const mots = normaliser(f.recherche ?? '').split(' ').filter(Boolean);
      const chiffres = (f.recherche ?? '').replace(/\D/g, '');
      const trouves = b.candidats
        .filter((c) => (!f.statut || c.statut === f.statut) && (!f.classe || c.classe === f.classe)
          && (!f.etablissement || normaliser(c.etablissement) === normaliser(f.etablissement))
          && (!f.enseignant || c.enseignant?.nom === f.enseignant))
        .filter((c) => {
          if (!mots.length) return true;
          const texte = normaliser(`${c.prenom} ${c.nom} ${c.etablissement} ${c.classe}`);
          if (mots.every((m) => texte.includes(m))) return true;
          return chiffres.length >= 4 && [c.code, c.whatsapp, c.telephone, c.tuteur].some((n) => n.includes(chiffres));
        })
        .sort((x, y) => y.inscritLe.localeCompare(x.inscritLe));
      return { total: trouves.length, lignes: await Promise.all(trouves.slice(debut, debut + nombre).map((c) => this.resume(c))) };
    }, false);
  }

  choixFiltres() {
    return this.admin((b) => {
      const ecoles = new Map(b.candidats.map((c) => [normaliser(c.etablissement), c.etablissement]));
      const profs = new Set(b.candidats.flatMap((c) => (c.enseignant ? [c.enseignant.nom] : [])));
      const tri = (l: Iterable<string>) => [...l].sort((x, y) => x.localeCompare(y));
      return { etablissements: tri(ecoles.values()), enseignants: tri(profs) };
    }, false);
  }

  candidat(id: string): Promise<Candidat> {
    return this.admin(async (b) => {
      const c = this.trouver(b, id);
      const image = (t: keyof ImagesDossier) => (c.images ? this.o.images.adresse(cleImage(id, t)) : Promise.resolve(null));
      return {
        ...(await this.resume(c)),
        whatsapp: c.whatsapp, telephone: c.telephone, tuteur: c.tuteur, enseignantComplet: c.enseignant,
        inscritLe: c.inscritLe, moyenne: c.moyenne, motif: c.motif, aCorriger: c.aCorriger,
        photo: await image('photo'), bulletin: await image('bulletin'),
        resultat: this.resultats(b).get(id) ?? null,
      };
    }, false);
  }

  decider(id: string, d: Decision) {
    return this.admin((b) => {
      const c = this.trouver(b, id);
      if (d.type === 'corriger' && (!d.elements.length || !d.motif.trim()))
        throw new ErreurService('donnees', "Choisis ce qu'il faut corriger et écris le motif.");
      // Un dossier refusé a rendu sa place : il faut qu'il en reste une pour le reprendre.
      if (c.statut === 'refuse' && d.type !== 'refuser' && this.prises(b) >= b.reglages.places)
        throw new ErreurService('complet', 'Toutes les places sont prises.');
      if (d.type === 'valider') Object.assign(c, { statut: 'valide', moyenne: d.moyenne, motif: null, aCorriger: [] });
      else if (d.type === 'corriger') Object.assign(c, { statut: 'a_corriger', motif: d.motif.trim(), aCorriger: d.elements });
      else Object.assign(c, { statut: 'refuse', motif: d.motif.trim() || null, aCorriger: [] });
    });
  }

  supprimer(id: string) {
    return this.admin(async (b) => {
      this.trouver(b, id);
      b.candidats = b.candidats.filter((c) => c.id !== id);
      b.acces = b.acces.filter((x) => x !== id);
      for (const type of IMAGES) await this.o.images.effacer(cleImage(id, type));
    });
  }

  questions(niveau: Niveau) {
    return this.admin((b) => b.questions.filter((q) => q.niveau === niveau), false);
  }

  enregistrerQuestion(q: Omit<Question, 'id'> & { id?: string }) {
    return this.admin((b) => {
      const i = b.questions.findIndex((x) => x.id === q.id);
      if (i >= 0) b.questions[i] = { ...q, id: b.questions[i].id };
      else b.questions.push({ ...q, id: this.o.uuid() });
    });
  }

  supprimerQuestion(id: string) {
    return this.admin((b) => void (b.questions = b.questions.filter((q) => q.id !== id)));
  }

  importerQuestions(liste: Omit<Question, 'id'>[]) {
    return this.admin((b) => {
      const cle = (q: Omit<Question, 'id'>) => `${q.niveau}|${normaliser(q.texte)}|${q.choix.join('|')}`;
      const connues = new Set(b.questions.map(cle));
      const nouvelles = liste.filter((q) => !connues.has(cle(q)) && connues.add(cle(q)));
      b.questions.push(...nouvelles.map((q) => ({ ...q, id: this.o.uuid() })));
      return nouvelles.length;
    });
  }

  modifierReglages(r: Reglages) {
    return this.admin((b) => {
      if (!Number.isInteger(r.places) || r.places < 1 || r.places > 1000)
        throw new ErreurService('donnees', 'Le nombre de places va de 1 à 1 000.');
      const perdue = b.candidats.find((c) => !niveauDe(r.classes, c.classe));
      if (perdue) throw new ErreurService('donnees', `La classe ${perdue.classe} a déjà des candidats. Garde-la.`);
      const eleve = b.cours.eleves.find((e) => !niveauDe(r.classes, e.classe));
      if (eleve) throw new ErreurService('donnees', `La classe ${eleve.classe} a des élèves aux cours. Garde-la.`);
      if (r.prime !== null && !(Number.isInteger(r.prime) && r.prime > 0)) throw new ErreurService('donnees', 'Écris la somme en chiffres.');
      b.reglages = { ...r };
    });
  }

  coursOrganisateur() {
    return this.admin((b) => ({ cours: b.cours, code: b.codeCours }), false);
  }

  changerCodeCours(code: string) {
    return this.admin((b) => {
      if (!/^\d{6}$/.test(code)) throw new ErreurService('donnees', 'Le code a 6 chiffres.');
      b.codeCours = code;
    });
  }

  exporter(): Promise<LigneExport[]> {
    return this.admin(async (b) => {
      const r = this.resultats(b);
      return b.candidats.map((c) => ({
        id: c.id, code: c.code, nom: c.nom, prenom: c.prenom, classe: c.classe, etablissement: c.etablissement,
        niveau: niveauDe(b.reglages.classes, c.classe), statut: c.statut, homonyme: c.homonyme,
        enseignant: c.enseignant?.nom ?? null, enseignantComplet: c.enseignant,
        whatsapp: c.whatsapp, telephone: c.telephone, tuteur: c.tuteur, inscritLe: c.inscritLe,
        moyenne: c.moyenne, motif: c.motif, aCorriger: c.aCorriger, resultat: r.get(c.id) ?? null,
      }));
    }, false);
  }
}
