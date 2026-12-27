import { afficherCode } from './texte';

type Eleve = { prenom: string; nom: string; classe: string; code: string };

export const messageCarte = (concours: string, e: Eleve) =>
  `${concours}\nCarte de candidat de ${e.prenom} ${e.nom} (${e.classe}).\nCode : ${afficherCode(e.code)}\nGarde bien ce code : il permet de retrouver l'inscription sur un autre téléphone.`;

export const messageBonjour = (concours: string, organisateur: string, e: Eleve) =>
  `Bonjour, ici ${organisateur}, pour « ${concours} ». Je vous écris au sujet du dossier de ${e.prenom} ${e.nom}.`;

export const messageCorrection = (concours: string, e: Eleve, motif: string) =>
  `Bonjour. ${concours} : le dossier de ${e.prenom} ${e.nom} est à corriger. Motif : ${motif}. Ouvrez l'application et touchez son nom.`;

export const messageEffacement = (concours: string) =>
  `Bonjour. Je demande l'effacement de mes données du concours « ${concours} ». Code du candidat : `;

export const messageCodeCours = (concours: string, code: string) =>
  `Bonjour. ${concours} : voici le code des enseignants pour les cours de remise à niveau : ${code}\nOuvrez l'application, touchez « Cours de remise à niveau », puis entrez ce code. Ne le donnez pas aux élèves.`;
