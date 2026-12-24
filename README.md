# Chess Academy Offline — Collège Al Khawarizmi (El Hajeb)

Application web progressive (PWA) d'apprentissage des échecs, **100 % hors ligne** après la première ouverture. Arabe (par défaut, RTL), français, anglais ; thème sombre/clair ; mode enseignant et mode élève.

## Sections (toutes implémentées)
Tableau de bord · Apprendre · Pièces · Règles · Ouvertures · Tactique · Stratégie · Milieu de partie · Finales · Échiquier libre · Problèmes (140 vérifiés) · Jouer contre l'ordinateur (Stockfish local, 8 niveaux) · Deux joueurs (pendule) · Tournoi (suisse / toutes-rondes) · Progression de l'élève · Tableau de bord enseignant · Paramètres (profils, apparence, sauvegarde).

**Accueil** : prochaine leçon, problème du jour (le même pour toute la classe, calculé d'après la date), progression réelle par niveau, et la partie de l'Opéra (Paris, 1858) rejouée sur un petit échiquier avec bouton pause.
**Apparence** (Paramètres → « Échiquier et sons ») : 6 thèmes d'échiquier, 4 jeux de pièces en SVG embarqué, animation des coups et sons désactivables. Les sons sont synthétisés par le navigateur : aucun fichier audio. Ces choix sont propres à l'appareil (ils ne sont pas dans l'export JSON).

## Publier sur GitHub Pages (https, installable, hors ligne)
1. Créer un dépôt GitHub, y envoyer ce dossier (`git init && git add . && git commit -m "Chess Academy" && git branch -M main && git remote add origin <URL> && git push -u origin main`).
2. Dépôt → Settings → Pages → Source : **GitHub Actions**. Le workflow `.github/workflows/deploy.yml` construit et publie à chaque push.
3. Ouvrir `https://<utilisateur>.github.io/<dépôt>/` sur PC/téléphone, laisser charger, puis « Installer ». L'application fonctionne ensuite sans Internet.

## Installation (utilisateur) — voir `docs/LISEZMOI.txt`
`npm run package` produit `release/chess-academy-offline/` : `Demarrer.bat` + `serveur.cjs` (Node.js requis) + `app/`. Instructions Windows, tablettes, transfert par fichier : `docs/LISEZMOI.txt`, `docs/SAUVEGARDE.md`, `docs/VERIFICATION-HORS-LIGNE.md`.

## Développement
```
npm install
npm run dev        # développement
npm test           # 551 tests unitaires (vitest)
npm run test:e2e   # tests navigateur, en parallèle (après npm run build)
npm run package    # build + paquet de distribution
```
Tests navigateur dans `tests/e2e/` (Playwright pour Python : `pip install playwright`, puis `playwright install chromium`). `run_all.py` exporte les plans de solutions, démarre le serveur d'aperçu et lance tous les scripts ; `python tests/e2e/run_all.py phase13` n'en lance qu'une partie. `phase11` teste le paquet livré : lancer `npm run package` avant.

## Code secret enseignant
Paramètres → (mode enseignant) → « Code secret » : code de 4 à 8 chiffres, stocké haché. Une fois défini, le mode enseignant est demandé à chaque session, 5 erreurs = blocage de 30 s, et un **code de secours** (affiché une seule fois à la création) permet de le réinitialiser. Si le code et le code de secours sont perdus, il faut effacer les données du site (⚠ cela supprime aussi la progression : exporter avant).

## Rigueur du contenu
chess.js est la seule autorité sur les règles. Chaque leçon et chaque problème est vérifié par des tests (coups légaux, SAN canonique, mats forcés par recherche exhaustive) et par Stockfish (`scripts/verify-*.cjs`). Les problèmes douteux ont été retirés (`scripts/puzzle-exclusions.json`).

## Licences
Stockfish (GPL-3.0, fichiers `public/engine/`, texte de licence inclus) ; chess.js BSD-2 ; React MIT ; idb ISC ; polices Cairo/Inter OFL — toutes embarquées localement, aucun CDN.
Pièces « Classique » : dessins de Colin M. L. Burnett (Wikimedia Commons), fournis par react-chessboard (MIT). Pièces « Académie », « Royal », « Géométrique » et icônes : dessinées pour cette application (`src/board/shapes.ts`, `src/components/Icon.tsx`).
Le code de l'application doit rester disponible avec Stockfish (GPL) : fournir le dossier `src` avec toute distribution.

## Limites connues (honnêteté)
Voir `docs/RAPPORT-DE-TESTS.md`. En bref : testé avec Chromium/Playwright uniquement ; **installation Windows, installation Android, toucher sur vrais téléphones et plein écran réel non testés** ; niveaux de l'ordinateur ordonnés par résultats de matchs, non étalonnés en Elo ; les textes d'interface ajoutés en décembre 2026 (accueil, apparence, sons) sont à relire dans les 3 langues ; textes arabes/français partiellement générés à partir de modèles → relecture par un enseignant nécessaire ; l'anglais des leçons, problèmes et ouvertures est une traduction automatique à relire (100 % couvert par test, mais non relu par un enseignant) ; le code secret enseignant est une protection locale (contournable par une personne experte du navigateur) ; **pas de synchronisation automatique** (transfert par fichier uniquement) ; pas de lanceur d'exercices collectifs dédié ; en mode Deux joueurs, l'annulation d'un coup ne restitue pas le temps de la pendule ; tactiques « interférence » et « zwischenzug » non fournies.
