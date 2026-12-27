@AGENTS.md

# Cours de remise à niveau

- `docs/ORIENTATION.md` dit ce que veut le propriétaire. Il passe avant `docs/PROMPT.md`, dont seules les règles de sécurité, de confidentialité et de coût restent. L'avancement est dans `docs/SUIVI.md` : mets-le à jour à la fin.
- Une seule phase à la fois, puis on s'arrête. L'utilisateur débute : français simple, phrases courtes.
- Code, commentaires et textes en français. Vouvoiement, aucun détail inutile à l'écran, aucun emoji, aucune vraie donnée d'élève.
- Deux applications : écrans dans `src/app-enseignant` et `src/app-admin`, choisis par `EXPO_PUBLIC_APPLI` (`app.config.ts`). Rien de l'administrateur ne doit entrer dans l'application des enseignants : `src/services/admin.ts` et `src/etat/admin.ts` ne s'importent que depuis `src/app-admin`.
- `src/domaine` : règles pures, testées. `src/services` : contrat et versions. `src/plateforme` : ce qui change entre Android et navigateur. `src/etat` : file hors ligne et données partagées.
- Avant chaque commit : `npm run controle`, et `npm run scenes` si un écran change.
