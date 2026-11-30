# Chess Academy Offline — Collège Al Khawarizmi (El Hajeb)

Application web progressive (PWA) d'apprentissage des échecs, **100 % hors ligne** après la première ouverture. Arabe (par défaut, RTL), français, anglais ; thème sombre/clair ; mode enseignant et mode élève.
Superviseurs : Izem El Hassaine, Ayoub Zemzmi.

## Sections (toutes implémentées)
Tableau de bord · Apprendre · Pièces · Règles · Ouvertures · Tactique · Stratégie · Milieu de partie · Finales · Échiquier libre · Problèmes (140 vérifiés) · Jouer contre l'ordinateur (Stockfish local, 8 niveaux) · Deux joueurs (pendule) · Tournoi (suisse / toutes-rondes) · Progression de l'élève · Tableau de bord enseignant · Paramètres (profils, sauvegarde).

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
npm test           # 531 tests unitaires (vitest)
npm run package    # build + paquet de distribution
```
Tests navigateur (Playwright Python) dans `tests/e2e/` : `npm run build`, `npx vite preview --port 4173 --host 127.0.0.1`, puis `python3 tests/e2e/phaseN_*.py` (certains prennent un plan exporté par `scripts/export-*-plan.ts`).

## Code secret enseignant
Paramètres → (mode enseignant) → « Code secret » : code de 4 à 8 chiffres, stocké haché. Une fois défini, le mode enseignant est demandé à chaque session, 5 erreurs = blocage de 30 s, et un **code de secours** (affiché une seule fois à la création) permet de le réinitialiser. Si le code et le code de secours sont perdus, il faut effacer les données du site (⚠ cela supprime aussi la progression : exporter avant).

## Rigueur du contenu
chess.js est la seule autorité sur les règles. Chaque leçon et chaque problème est vérifié par des tests (coups légaux, SAN canonique, mats forcés par recherche exhaustive) et par Stockfish (`scripts/verify-*.cjs`). Les problèmes douteux ont été retirés (`scripts/puzzle-exclusions.json`).

## Licences
Stockfish (GPL-3.0, fichiers `public/engine/`, texte de licence inclus) ; chess.js BSD-2 ; React MIT ; idb ISC ; polices Cairo/Inter OFL — toutes embarquées localement, aucun CDN.
Le code de l'application doit rester disponible avec Stockfish (GPL) : fournir le dossier `src` avec toute distribution.

## Limites connues (honnêteté)
Voir `docs/RAPPORT-DE-TESTS.md`. En bref : testé avec Chromium/Playwright uniquement ; **installation Windows, installation Android, toucher sur vrais téléphones et plein écran réel non testés** ; niveaux de l'ordinateur ordonnés par résultats de matchs, non étalonnés en Elo ; textes arabes/français partiellement générés à partir de modèles → relecture par un enseignant nécessaire ; l'anglais des leçons, problèmes et ouvertures est une traduction automatique à relire (100 % couvert par test, mais non relu par un enseignant) ; le code secret enseignant est une protection locale (contournable par une personne experte du navigateur) ; **pas de synchronisation automatique** (transfert par fichier uniquement) ; pas de lanceur d'exercices collectifs dédié ; en mode Deux joueurs, l'annulation d'un coup ne restitue pas le temps de la pendule ; tactiques « interférence » et « zwischenzug » non fournies.
