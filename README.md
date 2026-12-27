# Cours de remise à niveau

Deux applications Android dans un seul projet :

- **Cours Enseignant** : classes, dates des cours, élèves, appel, assiduité, notes. Ni compte, ni code.
- **Cours Admin** : suivi des élèves, premier du lycée, choix des 10 élèves de la formation en IA, fichiers Excel.

Les besoins sont dans `docs/ORIENTATION.md`, l'avancement dans `docs/SUIVI.md`.

## Essayer sur un ordinateur

```
npm install
npm run enseignant
npm run admin
```

## Contrôles

- `npm run controle` : types, règles de code et tests.
- `npm run scenes` : les deux applications jouées dans un navigateur (demande Playwright).

## Fabriquer les APK

- Test : `eas build -p android --profile enseignant-test`, puis `--profile admin-test`.
- Réel (après la phase 3) : `--profile enseignant`, puis `--profile admin`.

La variable `EXPO_PUBLIC_APPLI` choisit l'application (`app.config.ts`). L'application des enseignants ne contient pas les écrans de l'administrateur.

## Choix faits

- Dans la version de test, les données restent sur chaque téléphone. Le partage arrive en phase 3 (Supabase).
- Sans réseau, tout est noté sur le téléphone puis envoyé automatiquement.
- Un élève qui n'a pas été noté un jour de cours est « non noté », pas « absent ».
- Un jour de cours est un jour où au moins un élève de la classe a été noté.
- Si les dates d'une classe changent, les présences en dehors sont gardées mais ne comptent plus.
- L'ancienne version « concours » reste dans l'historique Git (version 1.1.0).
