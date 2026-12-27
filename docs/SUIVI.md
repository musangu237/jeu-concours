# Suivi

## Phase 1 : l'application, sans base

Fait :
- Projet Expo SDK 58, icône, configuration Android (7 et plus, APK léger).
- Tous les écrans en mode `demo` : élève, enseignant, code, dossier, correction, quiz, résultats, organisateur.
- 30 candidats inventés, 66 questions d'exemple, compte organisateur de démonstration.
- 24 tests des règles. 4 scènes jouées dans le navigateur, captures relues.
- Code Android compilé (`expo export`), configuration native générée et relue.

Pas encore vérifié, car il faut un vrai téléphone (phase 2) :
- appareil photo, enregistrement de la carte dans la galerie, zoom à deux doigts, partage des fichiers Excel, ouverture de WhatsApp.

En attente de l'utilisateur :
- dans les réglages : nom du concours, lots, règlement, dates, classes, nom et WhatsApp de l'organisateur.

## Phase 2 : l'APK de test — en cours

Fait :
- `eas.json` (profils `preview` et `production`, chacun un APK) et `app.config.ts` (nom et identifiant de test).
- Configuration native des deux variantes générée et relue. Le compte de démonstration est absent de la version de production.

- Projet Expo `@musangu237/jeu-concours` créé. Clé de signature de test gardée par Expo.
- Premier APK de test réussi le 26/12/2026 (build 4dce0327, version 1.0.0). Le lien marche jusqu'au 09/01/2027. 1 build utilisé sur 15 en décembre.

Reste :
- essai sur un vrai téléphone, puis « APK validé » ou corrections.

## Ajout demandé le 27/12/2026 : cours de remise à niveau

Demande : les enseignants enregistrent les élèves par classe et notent, même pour des jours passés, la présence et l'assiduité. À la fin, on choisira une règle de sélection avec ces données. Lots : premier ou première du lycée = une somme écrite par l'organisateur + une formation en IA ; 10 autres élèves = une formation en IA.

Fait en mode `demo` : écrans `src/app/cours`, page `organisateur/cours`, règles `src/domaine/cours.ts`, file sans réseau `src/etat/file-cours.ts`, 2 exports Excel, somme à gagner dans les réglages. 8 tests et 1 scène en plus.

À prévoir en phase 3 : tables élèves des cours et suivis (une ligne par élève et par jour), accès donné par le code des enseignants, vérifié par la base et limité à 5 essais ; le code ne sort jamais avec les réglages publics.

À décider avec l'utilisateur à la fin des cours : la règle de sélection.

Builds : le 27/12/2026, deux builds `preview` ont échoué, car le serveur Maven d'Expo ne répondait pas. `EAS_BUILD_DISABLE_MAVEN_CACHE` l'évite dans `eas.json`.

## Phase 3 : la base Supabase — à faire, après « APK validé »
## Phase 4 : PRODUCTION.md — à faire
