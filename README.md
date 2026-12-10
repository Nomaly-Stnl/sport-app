# Haltère Ego 🏋️

PWA de suivi muscu perso : séance du jour, image de l'exercice, objectif (séries × reps @ charge), validation en 1 tap (⬇️ Moins / ✅ Fait / ⬆️ Amélioré).
100 % locale (IndexedDB), fonctionne hors ligne, installable depuis Chrome Android.

## Fonctionnement

- **Cycle de séances en boucle** : la séance non faite reste en attente. Les jours de repos passent automatiquement avec le calendrier, mais les séances **ne sont jamais sautées automatiquement** (anti-skip du leg day). Sauter = action explicite, comptée 🐔.
- **Charges** : une charge de base par exercice, partagée entre tous les programmes. « Amélioré » = nouvelle base.
- **Mode reprise** : charges à 60 → 70 → 80 → 90 % sur 4 semaines, puis retour auto à 100 %.
- **Photos** : bouton 📷 sur chaque exercice (photo de la planche du livre). Stockées compressées sur le téléphone.
- **Sauvegarde** : Réglages → Exporter (partage Android : WhatsApp, NAS, Drive…). Import = restauration ou nouveau programme.

## Structure

```
index.html  style.css  app.js     app (vanilla JS, aucune dépendance)
sw.js                             cache hors ligne (incrémenter CACHE à chaque mise à jour)
manifest.webmanifest  icons/      installation PWA
programs/exercises.json           catalogue d'exercices (nom, groupe, page du livre, conseils)
programs/*.json                   programmes intégrés + index.json
```

## Format d'un programme (import)

```json
{
  "format": "haltere-ego-program",
  "id": "mon-programme",
  "name": "Nom affiché",
  "desc": "Description courte",
  "rotation": ["a", "b", "rest", "c", "rest"],
  "sessions": {
    "a": { "name": "Séance A", "exercises": [ { "ex": "dev_couche", "sets": [4, 4], "reps": [12, 6] } ] }
  },
  "exercises": { "nouvel_exo": { "name": "…", "group": "pecs", "page": null, "eq": "halteres", "tips": "…" } }
}
```

`sets` = [min, max] séries, `reps` = [début, fin] (pyramide 12→6). `eq: "pdc"` = poids du corps (la charge = lest).
Groupes : pecs, dos, epaules, biceps, triceps, avantbras, abdos, quadri, ischio, mollets.

## Déploiement (GitHub Pages)

Settings → Pages → Branch `main` / root. Ouvrir l'URL dans Chrome Android → menu ⋮ → « Installer l'application ».

## Mise à jour

Modifier le code → incrémenter `CACHE` dans `sw.js` → push. L'app se met à jour au 2e lancement.
