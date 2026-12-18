/**
 * KENITRA PAS CHER – Google Apps Script (à coller dans le Sheet ADMIN : Extensions > Apps Script)
 *
 * 1) Reçoit les articles envoyés par le formulaire « Je veux vendre » (doPost) : enregistre les photos dans Drive et une ligne par article dans l'onglet « Soumissions ».
 * 2) Menu « Kenitra pas cher » : publie les articles approuvés dans le Google Sheet PUBLIC et envoie une notification push (OneSignal).
 *
 * Propriétés du script (Paramètres du projet > Propriétés du script) :
 *   PUBLIC_SHEET_ID   (obligatoire) identifiant du Sheet public (la partie entre /d/ et /edit dans son adresse)
 *   ADMIN_EMAIL       (facultatif) e-mail prévenu à chaque soumission
 *   SITE_URL          (facultatif) adresse du site, utilisée dans les notifications
 *   ONESIGNAL_APP_ID  (facultatif) et ONESIGNAL_API_KEY : pour envoyer les notifications depuis le menu
 *   EXPIRATION_DAYS   (facultatif) durée d'affichage d'un article, 30 par défaut
 */
var SUB_SHEET = 'Soumissions';
var HEADERS = ['ref', 'date', 'statut', 'vendeur_nom', 'boutique', 'whatsapp', 'telephone', 'quartier', 'categorie', 'titre', 'description', 'prix', 'photo'];

function prop_(k, d) { return PropertiesService.getScriptProperties().getProperty(k) || d || ''; }
function safe_(v, max) { v = String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max || 200); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- 1. Réception des soumissions ---------- */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var d = JSON.parse(e.postData.contents);
    if (d.hp) return json_({ ok: false });
    var v = d.vendeur || {}, arts = d.articles || [];
    if (!/^0[5-7]\d{8}$/.test(String(v.whatsapp || '')) || String(v.nom || '').length < 2) return json_({ ok: false, error: 'vendeur' });
    if (!arts.length || arts.length > 10) return json_({ ok: false, error: 'articles' });

    var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(SUB_SHEET) || ss.insertSheet(SUB_SHEET);
    if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
    // limite : 40 lignes par numéro et par jour
    var rows = sh.getDataRange().getValues(), since = Date.now() - 864e5, n = 0;
    for (var i = 1; i < rows.length; i++) if (String(rows[i][5]) === String(v.whatsapp) && new Date(rows[i][1]).getTime() > since) n++;
    if (n + arts.length > 40) return json_({ ok: false, error: 'limite' });

    var folderId = prop_('FOLDER_ID'), folder;
    if (folderId) folder = DriveApp.getFolderById(folderId);
    else { var it = DriveApp.getFoldersByName('Kenitra pas cher - photos'); folder = it.hasNext() ? it.next() : DriveApp.createFolder('Kenitra pas cher - photos'); PropertiesService.getScriptProperties().setProperty('FOLDER_ID', folder.getId()); }

    var ref = safe_(d.ref, 30), now = new Date(), out = [];
    arts.forEach(function (a, k) {
      var m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(a.photo || ''));
      if (!m || m[1].length > 600000) return;
      var blob = Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', ref + '-' + (k + 1) + '.jpg');
      var f = folder.createFile(blob); f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      out.push([ref, now, 'nouveau', safe_(v.nom, 60), safe_(v.boutique, 60), safe_(v.whatsapp, 20), safe_(v.whatsapp, 20), safe_(v.quartier, 40), safe_(v.categorie, 30),
        safe_(a.titre, 80), safe_(a.description, 500), safe_(a.prix, 30), 'https://lh3.googleusercontent.com/d/' + f.getId() + '=w900']);
    });
    if (!out.length) return json_({ ok: false, error: 'photos' });
    sh.getRange(sh.getLastRow() + 1, 1, out.length, HEADERS.length).setValues(out);
    var mail = prop_('ADMIN_EMAIL');
    if (mail) MailApp.sendEmail(mail, 'Kenitra pas cher : ' + out.length + ' nouvel(s) article(s) de ' + v.nom, 'Référence ' + ref + '\nVendeur : ' + v.nom + ' ' + (v.boutique || '') + '\nWhatsApp : ' + v.whatsapp + '\n\nOuvrez le Sheet admin, onglet Soumissions : ' + ss.getUrl());
    return json_({ ok: true, ref: ref });
  } catch (err) { return json_({ ok: false, error: String(err) }); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}

/* ---------- 2. Menu admin ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kenitra pas cher')
    .addItem('Publier les articles approuvés', 'publierApprouves')
    .addItem('Envoyer une notification', 'notifierManuel')
    .addToUi();
}

function table_(sh) {
  var v = sh.getDataRange().getValues(), h = v.shift().map(String);
  return { head: h, rows: v, idx: function (n) { return h.indexOf(n); } };
}
function appendObj_(sh, head, obj) { sh.appendRow(head.map(function (h) { return obj[h] == null ? '' : obj[h]; })); }
function fmt_(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }

function publierApprouves() {
  var ui = SpreadsheetApp.getUi(), pubId = prop_('PUBLIC_SHEET_ID');
  if (!pubId) return ui.alert('Renseignez PUBLIC_SHEET_ID dans les propriétés du script (voir ADMIN.md).');
  var pub = SpreadsheetApp.openById(pubId), shA = pub.getSheetByName('articles'), shV = pub.getSheetByName('vendeurs');
  if (!shA || !shV) return ui.alert("Le Sheet public doit contenir les onglets « articles » et « vendeurs ».");
  var sub = SpreadsheetApp.getActive().getSheetByName(SUB_SHEET), T = table_(sub), c = function (n) { return T.idx(n); };
  var A = table_(shA), Vd = table_(shV);
  var days = Number(prop_('EXPIRATION_DAYS', '30')), today = new Date(), exp = new Date(Date.now() + days * 864e5);
  var vendors = {}, maxV = 0, nArt = 0, names = {}, cats = {};
  Vd.rows.forEach(function (r) { var w = String(r[Vd.idx('whatsapp')]).replace(/\D/g, '').replace(/^212/, '0'); vendors[w] = String(r[Vd.idx('id')]); var m = /^v(\d+)$/.exec(String(r[Vd.idx('id')])); if (m) maxV = Math.max(maxV, +m[1]); });
  var maxA = 0; A.rows.forEach(function (r) { var m = /^a(\d+)$/.exec(String(r[A.idx('id')])); if (m) maxA = Math.max(maxA, +m[1]); });

  T.rows.forEach(function (r, i) {
    if (String(r[c('statut')]).toLowerCase() !== 'approuve') return;
    var w = String(r[c('whatsapp')]).replace(/\D/g, '').replace(/^212/, '0'), vid = vendors[w];
    if (!vid) {
      vid = 'v' + (++maxV); vendors[w] = vid;
      var nom = r[c('boutique')] || r[c('vendeur_nom')];
      appendObj_(shV, Vd.head, { id: vid, nom: nom, type: r[c('boutique')] ? 'entreprise' : 'particulier', partenaire: 'NON', logo: '', description: '', whatsapp: '212' + w.replace(/^0/, ''), telephone: '+212' + w.replace(/^0/, ''), quartier: r[c('quartier')], categories: r[c('categorie')], actif: 'OUI' });
    }
    appendObj_(shA, A.head, { id: 'a' + ('000' + (++maxA)).slice(-3), statut: 'publie', date_publication: fmt_(today), date_expiration: fmt_(exp), titre: r[c('titre')], description: r[c('description')],
      prix: r[c('prix')], unite: '', categorie: r[c('categorie')], vendeur_id: vid, quartier: r[c('quartier')], photo: r[c('photo')], a_la_une: 'NON', promo: 'NON', prix_barre: '' });
    sub.getRange(i + 2, c('statut') + 1).setValue('publie');
    nArt++; names[r[c('boutique')] || r[c('vendeur_nom')]] = 1; cats[r[c('categorie')]] = 1;
  });
  if (!nArt) return ui.alert("Aucun article avec le statut « approuve ».");
  var who = Object.keys(names), msg = nArt + ' nouveau' + (nArt > 1 ? 'x' : '') + ' article' + (nArt > 1 ? 's' : '') + ' : ' + who.slice(0, 3).join(', ') + (who.length > 3 ? '…' : '');
  var sent = notifier_('Nouveautés sur Kenitra pas cher', msg, '#/explorer', Object.keys(cats));
  ui.alert(nArt + ' article(s) publié(s).\n' + (sent === true ? 'Notification envoyée.' : 'Notification non envoyée : ' + sent) + '\nLe site affiche les changements dans quelques minutes.');
}

function notifierManuel() {
  var ui = SpreadsheetApp.getUi(), t = ui.prompt('Notification', 'Titre :', ui.ButtonSet.OK_CANCEL); if (t.getSelectedButton() !== ui.Button.OK) return;
  var m = ui.prompt('Notification', 'Message :', ui.ButtonSet.OK_CANCEL); if (m.getSelectedButton() !== ui.Button.OK) return;
  var r = notifier_(t.getResponseText(), m.getResponseText(), '#/accueil', []);
  ui.alert(r === true ? 'Notification envoyée.' : 'Non envoyée : ' + r);
}

/** Envoie une notification OneSignal aux abonnés « tout recevoir » ou aux catégories concernées. Retourne true ou un message d'erreur. */
function notifier_(title, msg, hash, cats) {
  var app = prop_('ONESIGNAL_APP_ID'), key = prop_('ONESIGNAL_API_KEY');
  if (!app || !key) return "OneSignal n'est pas configuré (envoyez la notification depuis le tableau de bord OneSignal).";
  var filters = [{ field: 'tag', key: 'notif_all', relation: '=', value: '1' }];
  (cats || []).forEach(function (cid) { filters.push({ operator: 'OR' }); filters.push({ field: 'tag', key: 'cat_' + cid, relation: '=', value: '1' }); });
  var body = { app_id: app, filters: filters, headings: { en: title, fr: title }, contents: { en: msg, fr: msg }, url: (prop_('SITE_URL') || '') + (hash || '') };
  try {
    var res = UrlFetchApp.fetch('https://api.onesignal.com/notifications?c=push', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Key ' + key }, payload: JSON.stringify(body), muteHttpExceptions: true });
    return res.getResponseCode() < 300 ? true : 'erreur ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 150);
  } catch (e) { return String(e); }
}
