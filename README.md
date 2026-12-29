# Fonte Club 🏋️

PWA de suivi muscu perso : séance du jour, image de l'exercice, objectif (séries × reps @ charge), validation en 1 tap (⬇️ Moins / ✅ Fait / ⬆️ Amélioré).
100 % locale (IndexedDB), hors ligne, installable depuis Chrome Android.

## Fonctionnement

- **Cycle de séances en boucle** : une séance non faite reste en attente. Les repos passent automatiquement avec le calendrier, les séances **jamais** (anti-skip du leg day). Sauter = action explicite, comptée 🐔.
- **Matériel** : Réglages → Mon matériel (+ réglage exercice par exercice). Un exercice impossible est remplacé automatiquement par une variante (même mouvement → même muscle). Bouton 🔁 Variante pendant la séance pour choisir soi-même (mémorisé).
- **Double progression** : d'abord les reps (⬆️ → « Plus de reps »), puis la charge. Après 2 séances validées à la même charge, l'app propose +charge (×2 pour jambes / soulevé de terre).
- **Mode reprise** : charges à 60 → 70 → 80 → 90 % sur 4 semaines, puis retour auto à 100 %.
- **Séances courtes** (par défaut 3 exercices max) : chaque séance du programme est découpée en parties, enchaînées dans l'ordre. Réglable dans Réglages → Format des séances.
- **Illustrations** : 2 photos par exercice (position de départ / d'arrivée, animées) issues de [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (domaine public, Unlicense). Bouton appareil photo pour mettre sa propre image (stockée sur le téléphone).
- **Sauvegarde** : Réglages → Exporter (partage Android : WhatsApp, NAS, Drive…). Import = restauration ou nouveau programme.
- **Machine à niveaux** : chaque exercice de la machine se note en kilos ou en niveaux (1 à 12), au choix, une fois (Réglages → Exercices, ou question au premier usage). Les niveaux ne se comparent qu'au sein d'un même exercice.
- **Fin de séance** : 3 questions en 10 s (effort 1–5, forme, douleur + zone) et une remarque facultative.
- **Coach mensuel** : Historique → Bilan du mois → « Copier le résumé » (texte à coller dans un projet Claude), puis « Coller la réponse » : l'app lit le bloc JSON `fonte-club-coach`, propose 3 décisions à valider, applique celles retenues et affiche le **cap du mois** sur l'accueil.
- **Animations** : maintenir pour confirmer (sauter, annuler, tout effacer), carte qui suit le doigt, pastilles qui glissent, fenêtres qui s'ouvrent depuis le bouton, remplissage du cap, annulation après « Fait », chiffres qui défilent, records. Respecte « réduire les animations ».
- **Mises à jour** : bandeau « Nouvelle version — Actualiser » quand une nouvelle version est publiée.

## Structure

```
index.html  style.css  app.js     app (vanilla JS, aucune dépendance)
sw.js                             cache hors ligne + détection des mises à jour
manifest.webmanifest  icons/      installation PWA
programs/exercises.json           catalogue (77 exercices : groupe, mouvement, matériel requis, page du livre, conseils)
programs/*.json                   programmes intégrés + index.json
img/<exercice>-0.jpg, -1.jpg      illustrations (Free Exercise DB, domaine public)
```

## Publier une mise à jour

1. Modifier le code.
2. **Incrémenter `VERSION` dans `sw.js`** (sinon les téléphones ne voient pas la mise à jour).
3. Commit + push. À la prochaine ouverture, l'app affiche le bandeau « Actualiser ».

## Format des décisions du coach

```json
{ "format": "fonte-club-coach", "month": "2027-01", "summary": "…", "sessionsTarget": 16,
  "decisions": [ { "title": "…", "detail": "…", "why": "…", "actions": [ { "type": "sets", "ex": "rowing", "delta": 1 } ] } ] }
```

Actions : `swap` (from, to), `sets` (ex, delta ±1), `target` (ex, load), `next` (session), `split` (value 0/2/3/4), `program` (id). Tout est revalidé à l'import ; une action inconnue est ignorée.

## Format d'un programme (import)

```json
{
  "format": "fonte-club-program",
  "id": "mon-programme",
  "name": "Nom affiché",
  "desc": "Description courte",
  "rotation": ["a", "b", "rest", "c", "rest"],
  "sessions": {
    "a": { "name": "Séance A", "exercises": [ { "ex": "dev_couche", "sets": [4, 4], "reps": [12, 6] } ] }
  },
  "exercises": {
    "nouvel_exo": { "name": "…", "group": "pecs", "pattern": "push_h", "req": ["halteres", "banc"], "page": null, "eq": "charge", "tips": "…" }
  }
}
```

- `sets` = [min, max] séries · `reps` = [début, fin] (pyramide 12→6) · `unit: "s"` = reps en secondes (gainage).
- `eq: "pdc"` = poids du corps (la charge = lest).
- `req` : barre, halteres, banc, banc_incl, rack, smith, barre_fixe, paralleles, poulie_haute, poulie_basse, pec_deck, leg_ext, leg_curl, presse, hack, mollets_machine, roue.
- Groupes : pecs, dos, epaules, biceps, triceps, avantbras, abdos, quadri, ischio, fessiers, mollets.

## Déploiement (GitHub Pages)

Settings → Pages → Branch `main` / root. Ouvrir l'URL dans Chrome Android → menu ⋮ → « Installer l'application ».
