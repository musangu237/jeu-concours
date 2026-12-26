@AGENTS.md

# Jeu Concours

- Le cahier des charges est dans `docs/PROMPT.md`. L'avancement est dans `docs/SUIVI.md` : lis les deux avant de travailler, et mets `SUIVI.md` à jour à la fin.
- Une seule phase à la fois, puis on s'arrête. L'utilisateur débute : français simple, phrases courtes.
- Code, commentaires et textes en français. Aucun emoji, aucune vraie donnée d'élève.
- `src/domaine` : règles pures, testées. `src/services` : le contrat `DataService` et ses versions. `src/plateforme` : ce qui change entre Android et navigateur. `src/etat` : file d'attente et données partagées. `src/app` : les écrans.
- Les écrans passent toujours par `service` (`src/services/index.ts`). Ils ne savent pas quelle version tourne.
- Avant chaque commit : `npm run controle`. Pour les scènes dans le navigateur : `npm run scenes`.
