/* Installation de l'application + notifications OneSignal (étiquettes selon les préférences) */
(() => {
  "use strict";
  const C = window.KPC, A = window.App, $ = A.$, appId = C.push && C.push.onesignalAppId;
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const base = location.pathname.replace(/[^/]*$/, "");
  let deferred = null, OS = null, granted = false;
  if (!appId && "serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
  const hint = () => A.info("Installer sur iPhone", A.h("p", {}, "Dans Safari, touchez le bouton Partager puis « Sur l'écran d'accueil ». Ouvrez ensuite l'application depuis l'écran d'accueil pour activer les notifications."));

  function ui() {
    const bi = $("#btnInstall"), bp = $("#btnPush"), note = $("#pushNote"), inote = $("#installNote"); if (!bi) return;
    bi.hidden = standalone || !(deferred || ios); if (standalone) inote.textContent = "Application installée ✓";
    bi.onclick = async () => { if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; ui(); } else hint(); };
    bp.hidden = !appId || granted || !(OS || ios);
    if (!appId) note.textContent = "Bientôt disponible."; else if (granted) note.textContent = "Notifications activées ✓";
    bp.onclick = () => { if (ios && !standalone) return hint(); OS && OS.Notifications.requestPermission(); };
  }
  document.addEventListener("kpc:alerts", ui);
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; ui(); });
  addEventListener("appinstalled", () => { deferred = null; ui(); });

  function sync() {
    if (!OS) return; const p = A.prefs, t = { notif_all: p.all ? "1" : "0", notif_promos: p.promos ? "1" : "0" };
    (A.V.cats || []).forEach(c => t["cat_" + c.id] = p.cats[c.id] ? "1" : "0");
    (A.V.partners || []).forEach(v => t["vendor_" + v.id] = p.vendors[v.id] ? "1" : "0");
    try { OS.User.addTags(t); } catch (_) {}
  }
  window.Push = { sync };
  if (appId) {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    const s = document.createElement("script"); s.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js"; s.defer = true; document.head.append(s);
    OneSignalDeferred.push(async O => {
      await O.init({ appId, serviceWorkerPath: "sw.js", serviceWorkerParam: { scope: base }, notifyButton: { enable: false }, allowLocalhostAsSecureOrigin: true });
      OS = O; granted = O.Notifications.permission === true; sync(); ui();
      O.Notifications.addEventListener("permissionChange", g => { granted = g === true; sync(); ui(); });
    });
  }
})();
