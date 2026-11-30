# Rapport de tests

Date : 2026-11-29. Environnement : conteneur Linux, Chromium (Playwright), Node. **Aucun test sur Windows, Android, iOS ou matériel tactile réel.**

## Tests unitaires (vitest) : 542 réussis / 542
Règles et contenu (légalité des coups, SAN, mats forcés), pendule, moteur de tournoi (toutes-rondes pour n=2…16 : chaque paire une fois, couleurs équilibrées ; suisse : jamais de revanche, un seul exempt par joueur), stockage (IndexedDB simulée), sauvegarde/import validés (y compris tournois), niveaux du moteur.

## Tests navigateur (Playwright, souris/clics réels)
| Fichier | Couvre |
|---|---|
| phase1–4 | navigation, langues/RTL, thèmes, échiquier, leçons, ouvertures, hors ligne |
| phase5_tactics, phase6_endgames | résolution de toutes les leçons par clics |
| phase7_puzzles | problèmes : bons/mauvais coups, indices, progression |
| phase8_computer | partie contre Stockfish (coups légaux), niveaux, autosauvegarde, hors ligne |
| phase9_classroom | profils, progression, tableau enseignant, export/import |
| phase10_tournament | 20 vérifications : création, refus, suisse 6 joueurs, classement, rechargement, CSV, impression/PDF, sauvegarde, suppression, hors ligne, mobile 390 px |
| phase12_pin_and_screens | code enseignant (16 vérifications : format, blocage, secours, verrou après rechargement) + 306 pages (3 langues × 6 tailles d'écran × 17 routes) sans débordement horizontal |
| phase11_packaged_offline | paquet livré : service worker, serveur arrêté puis rechargement, sections et wasm servis hors ligne |

## Vérification Stockfish (Node)
Leçons et problèmes rejoués ; 3 problèmes retirés après analyse profondeur 18 ; niveaux 1→8 classés par matchs (non étalonnés Elo).

## Limites des tournois
Suisse simplifié (appariement avec retour arrière, sans flotteurs FIDE complets). Rondes maximum établies par simulation (n−1 si n≤4, n−2 si n impair, n−3 si n pair) ; au-delà, choisir toutes-rondes. PDF = impression du navigateur (« Enregistrer au format PDF »). Résultats saisis à la main.

## Exigences non vérifiées (à faire par un humain)
Installation sur Windows et Android ; fonctionnement hors ligne sur ces appareils ; toucher sur téléphone réel ; plein écran enseignant réel (testé seulement via émulation) ; relecture pédagogique des textes arabes/français ; tailles d'écran testées : 1366×900 et 390×800 seulement.

## Langues
Arabe et français : contenu d'origine. Anglais : 1 306 textes uniques traduits (dictionnaire + modèles), contrôlés par test (aucun mot français courant, notation anglaise des coups). **Traduction non relue par un enseignant.**
