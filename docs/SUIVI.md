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

Reste :
- compte Expo de l'utilisateur, `eas init` (écrit l'identifiant du projet dans `app.json`), puis le build `preview` ;
- essai sur un vrai téléphone, puis « APK validé » ou corrections.

## Phase 3 : la base Supabase — à faire, après « APK validé »
## Phase 4 : PRODUCTION.md — à faire
