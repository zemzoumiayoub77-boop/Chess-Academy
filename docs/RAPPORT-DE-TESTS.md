# Rapport de tests

Dernière exécution complète : 2026-12-24, sous Windows 11 (Node 24.22, Chromium sans fenêtre piloté par Playwright 1.66). Exécution précédente : 2026-11-29, conteneur Linux.

**Jamais testé : vrai téléphone, vraie tablette, Android, iOS, Firefox, Safari, installation de l'application (y compris sous Windows).** Dans ce document, « téléphone » veut dire : écran de 390 px et toucher simulés par Chromium.

## Tests unitaires (`npm test`) : 551 réussis / 551
Règles et contenu (légalité des coups, SAN, mats forcés), pendule, moteur de tournoi (toutes-rondes pour n=2…16 : chaque paire une fois, couleurs équilibrées ; suisse : jamais de revanche, un seul exempt par joueur), stockage (IndexedDB simulée), sauvegarde/import validés (y compris tournois), niveaux du moteur, apparence de l'échiquier (réglages anciens ou abîmés, pièces à animer, choix du son, problème du jour, partie de l'Opéra rejouée par chess.js).

## Tests navigateur (`npm run test:e2e`) : 414 contrôles réussis / 414
24 parties lancées en parallèle, 2 minutes environ.

| Fichier | Contrôles | Couvre |
|---|---|---|
| phase1 | 15 | arabe et sens de lecture par défaut, 3 langues, thème clair, menu enseignant, menu sur téléphone, rechargement et navigation hors ligne |
| phase2 | 35 | échiquier libre : coups légaux et refusés, glisser-déposer, annuler et refaire, mat, promotion, flèches, PGN et FEN, hors ligne, toucher simulé |
| phase3 | 77 | 17 leçons de base (pièces, règles) faites en entier par clics ; erreurs, indices, solution, quiz raté, progression conservée |
| phase4 | 109 | 17 ouvertures : tous les coups, variantes, erreurs fréquentes, entraînement 5/5, lecture automatique, hors ligne |
| phase5 | 38 | 31 leçons faites en entier par clics : tactique (15), stratégie (13), milieu de partie (3) |
| phase6 | 12 | 6 finales faites en entier par clics |
| phase7 | 7 | les 140 problèmes résolus par clics ; solution affichée, erreurs comptées, progression conservée |
| phase8 | 14 | partie contre Stockfish local : réponses, indice, annulation, reprise après rechargement, bilan de partie, hors ligne |
| phase9 | 22 | profils, progression par élève, tableau enseignant, CSV, export, import et restauration, pendule du mode Deux joueurs |
| phase10 | 20 | tournoi : refus, suisse à 6 joueurs, toutes-rondes à 4, classement, CSV, impression et PDF, sauvegarde, hors ligne, 390 px |
| phase11 | 6 | paquet livré : serveur arrêté puis rechargement, sections et wasm servis hors ligne |
| phase12 | 22 | code secret enseignant ; 306 pages (3 langues × 6 tailles d'écran × 17 routes) sans débordement horizontal |
| phase13 | 37 | design : voir ci-dessous |

### phase13 : étape « Design » (décembre 2026)
- 6 thèmes d'échiquier et 4 jeux de pièces réellement distincts, conservés après rechargement et hors ligne.
- Coup joué au clic : la pièce glisse. Glisser-déposer : pas d'animation en double. Annulation : animée et silencieuse.
- Sons : une source audio démarre à chaque coup, aucune quand les sons sont coupés. **Le rendu sonore n'a pas été écouté.**
- Accueil : prochaine leçon, problème du jour, nom de l'élève, tous les liens valides, partie célèbre à l'arrêt si l'appareil demande moins d'animations.
- 3 langues × 4 largeurs (390, 768, 1366, 1920 px) × 2 thèmes, accueil et réglages : 48 écrans sans débordement ni texte coupé, boutons d'en-tête de même hauteur (44 px au moins).
- Contraste des textes (WCAG AA) : 15 pages × 2 thèmes, en français.
- Téléphone : la page défile quand le doigt part de l'échiquier de l'accueil ; elle ne défile pas depuis un échiquier de jeu.

## Vérification Stockfish (Node)
Leçons et problèmes rejoués ; 3 problèmes retirés après analyse profondeur 18 ; niveaux 1→8 classés par matchs (non étalonnés Elo). Exécution de novembre 2026 : le contenu n'a pas changé depuis.

## Solveur de mats
Accéléré en décembre 2026 (l'ancien dépassait le délai de 5 s d'un test). Comparé à l'ancien sur les 220 positions du contenu : mêmes coups pour les mats en 1 et en 2 (220 positions), et pour les mats en 3 sur les 25 positions d'au plus 4 pièces (l'ancien est trop lent sur les autres). Aucune différence.

## Limites des tournois
Suisse simplifié (appariement avec retour arrière, sans flotteurs FIDE complets). Rondes maximum établies par simulation (n−1 si n≤4, n−2 si n impair, n−3 si n pair) ; au-delà, choisir toutes-rondes. PDF = impression du navigateur (« Enregistrer au format PDF »). Résultats saisis à la main.

## À vérifier par un humain
- Installation sur Windows et Android, puis fonctionnement hors ligne sur ces appareils (`docs/VERIFICATION-HORS-LIGNE.md`).
- Toucher sur un vrai téléphone ; plein écran sur un vrai vidéoprojecteur.
- Écoute des sons.
- Relecture pédagogique des textes (voir ci-dessous).

## Langues
Arabe et français : contenu d'origine. Anglais : 1 306 textes uniques traduits (dictionnaire + modèles), contrôlés par test (aucun mot français courant, notation anglaise des coups). **Traduction non relue par un enseignant.**

Textes d'interface ajoutés en décembre 2026, **à relire dans les 3 langues** : clés `look.*`, `boardTheme.*`, `pieceSet.*`, `sound.*`, `dash.*` et `desc.*` de `src/i18n/ar.ts`, `fr.ts` et `en.ts`.
