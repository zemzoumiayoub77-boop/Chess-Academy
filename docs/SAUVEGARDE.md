# Sauvegarde, restauration et transfert

Toutes les données (profils, leçons, problèmes, parties contre l'ordinateur, tournois) sont dans le navigateur de l'appareil (IndexedDB). Rien n'est envoyé nulle part.

| Besoin | Où | Comment |
|---|---|---|
| Sauvegarder un élève | Paramètres → Sauvegarde | « Exporter cet élève » → fichier `.json` |
| Sauvegarder tout (élèves **et tournois**) | idem | « Exporter tout » |
| Ajouter les données d'un autre appareil | idem | « Importer et fusionner » : garde le meilleur score par leçon, ajoute les nouveaux élèves |
| Restaurer une sauvegarde complète | idem | « Importer et remplacer » (efface les données locales, confirmation demandée) |
| Résultats de classe | Tableau de bord enseignant | Export CSV (ouvrable dans Excel) |
| Résultats de tournoi | Tournoi → ouvrir | Export CSV ; « Imprimer / PDF » puis « Enregistrer au format PDF » |

Un fichier invalide est refusé en entier (aucune donnée partielle). Les fichiers produits avant l'ajout des tournois restent importables.
**Attention :** vider les données du navigateur ou désinstaller l'application efface les données locales — faire un export régulièrement.
