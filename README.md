# Kenitra pas cher – application web installable (phase 1)

Site statique (HTML, CSS, JavaScript) pour GitHub Pages. Données : Google Sheet publié. Soumissions vendeurs et publication : Google Apps Script (voir `ADMIN.md`). Notifications : OneSignal (voir `NOTIFICATIONS.md`).

```
index.html                 application (5 onglets : Accueil, Sélection, Catégories, Explorer, Alertes)
css/style.css              design
js/config.js               ⭐ liens Sheet, submitUrl, siteUrl, adminWhatsapp, OneSignal
js/app.js                  vues, fiche article, pop-up promo, préférences d'alertes
js/sell.js                 formulaire « Je veux vendre » (jusqu'à 10 articles avec photos compressées)
js/pwa.js, sw.js           installation, hors-ligne, notifications
js/sheets.js               lecture des onglets CSV
data/seed.json             données de départ (Evamarket, Alpha Rice) utilisées tant que les Sheets ne sont pas reliés
assets/                    images et icônes
apps-script/Code.gs        script à coller dans le Sheet admin
```

## Mise en ligne
1. Dépôt GitHub public, envoyer tout le contenu, Settings > Pages > branche `main` / racine.
2. Suivre `ADMIN.md` (Sheets + script) puis `NOTIFICATIONS.md`.
3. Mettre à jour `data/seed.json` n'est plus nécessaire une fois les Sheets reliés. Après un changement important de fichiers, augmenter `VERSION` dans `sw.js`.
4. Logo : remplacer `assets/icons/*` (script `python scripts/generer_icones.py logo.png`) et `assets/images/cover.jpg` (aperçu WhatsApp). Le logo actuel est provisoire.
