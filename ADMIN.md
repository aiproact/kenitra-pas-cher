# Guide administrateur – Kenitra pas cher (phase 1)

Trois éléments : le **site** (GitHub Pages), le **Sheet public** (ce que voient les visiteurs) et le **Sheet admin privé** (soumissions des vendeurs + script de publication).

## A. Préparer les deux Google Sheets (15 min)
1. Importez `kpc-google-sheet-public.xlsx` dans Google Drive, ouvrez avec Google Sheets. Pour **chacun des 7 onglets** (articles, vendeurs, categories, bannieres, promos, annonces, reglages) : Fichier > Partager > Publier sur le web > choisir l'onglet, format **CSV** > Publier. Copiez les 7 liens dans `js/config.js` (bloc `sheets`).
2. Importez `kpc-sheet-admin-prive.xlsx`, ouvrez avec Google Sheets. **Ne le publiez jamais.**

## B. Installer le script (10 min)
1. Dans le Sheet admin : Extensions > Apps Script. Remplacez le contenu par `apps-script/Code.gs`, enregistrez.
2. Paramètres du projet (engrenage) > Propriétés du script > ajoutez `PUBLIC_SHEET_ID` (l'identifiant du Sheet public, entre `/d/` et `/edit` dans son adresse), et si souhaité `ADMIN_EMAIL`, `SITE_URL` (adresse du site, avec `/` final).
3. Déployer > Nouveau déploiement > type **Application Web** : Exécuter en tant que **Moi**, Accès : **Tout le monde**. Autorisez les droits demandés (Drive, Sheets, e-mail). Copiez l'**URL de l'application Web**.
4. Collez cette URL dans `js/config.js` : `submitUrl: "..."`. Vous pouvez aussi renseigner `siteUrl` et `adminWhatsapp`.
5. Après chaque modification du script : Déployer > Gérer les déploiements > modifier > nouvelle version.
6. Fermez et rouvrez le Sheet admin : le menu **Kenitra pas cher** apparaît.

## C. Au quotidien
1. Un vendeur clique « Je veux vendre » : ses articles arrivent dans l'onglet **Soumissions** (statut `nouveau`), photos dans le dossier Drive « Kenitra pas cher - photos ». Vous recevez un e-mail si `ADMIN_EMAIL` est renseigné.
2. Vérifiez photo, prix et contenu. Mettez `approuve` (ou `refuse`) dans la colonne statut.
3. Menu **Kenitra pas cher > Publier les articles approuvés** : le script crée le vendeur s'il est nouveau, ajoute les articles au Sheet public (affichés 30 jours), passe la ligne à `publie` et envoie la notification (si OneSignal est configuré).
4. Vous pouvez aussi saisir des articles directement dans l'onglet `articles` du Sheet public, puis menu **Envoyer une notification**.
5. Pour mettre un article à la une ou en promo : `a_la_une` / `promo` = OUI dans le Sheet public. Carrousel : onglet `bannieres`. Pop-up : onglet `promos`.

## D. Sécurité et bonnes pratiques
- Le Sheet public est public : aucune donnée confidentielle. Le Sheet admin reste privé.
- Les photos envoyées sont accessibles par lien (non listées). Supprimez les photos refusées dans le dossier Drive.
- Le formulaire contient un piège anti-robots, limite 3 envois par jour et par appareil et 40 articles par numéro et par jour. Les cellules sont protégées contre l'injection de formules.
- Vérifiez chaque annonce avant publication (arnaques, objets interdits). Mentionnez-le aux vendeurs.
- N'ajoutez un vendeur comme « partenaire » (`partenaire = OUI`) qu'avec son accord. Evamarket et Alpha Rice sont déjà saisis comme exemples : confirmez-le avec eux.
- Limites connues : le script n'a pas pu être testé ici (pas d'accès à Google) ; faites un essai complet (envoi d'un article test, approbation, publication) avant d'ouvrir au public.
