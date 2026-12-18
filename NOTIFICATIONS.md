# Notifications – Kenitra pas cher (OneSignal, gratuit)

1. Créez un compte sur onesignal.com > New App > plateforme **Web** > **Custom Code**. Adresse du site : l'adresse exacte (GitHub Pages). Service worker : fichier `sw.js` (déjà fourni), portée = dossier du site.
2. Copiez l'**App ID** dans `js/config.js` (`push.onesignalAppId`). Publiez le site.
3. Pour les notifications automatiques à la publication : dans OneSignal > Settings > Keys & IDs, copiez la **REST API Key**. Dans Apps Script (propriétés du script) : `ONESIGNAL_APP_ID` et `ONESIGNAL_API_KEY`. **Ne mettez jamais cette clé dans le site.**
4. Test : ouvrez le site, onglet Alertes > Activer les notifications, acceptez. Dans OneSignal > Audience, un abonné apparaît. Puis publiez un article test depuis le menu du Sheet admin.

## Comment ça cible
Chaque utilisateur choisit ses alertes (onglet Alertes). L'appli enregistre des étiquettes OneSignal : `notif_all`, `notif_promos`, `cat_<id>`, `vendor_<id>` (valeurs 1 ou 0). Le script envoie la notification aux abonnés « toutes les nouveautés » ou à ceux qui ont coché la catégorie de l'article.

## Limites
- iPhone : notifications seulement si l'appli est ajoutée à l'écran d'accueil (iOS 16.4 ou plus).
- Cette intégration (service worker + REST API) est préparée mais doit être testée avec un vrai compte. Si l'API OneSignal a changé, vérifiez l'en-tête d'autorisation et l'adresse dans leur documentation.
- Envoyez peu de notifications (1 à 2 par jour au plus) pour éviter les désabonnements.
