(() => {
  "use strict";
  const C = window.KPC, Sh = window.Sheets;
  const $ = s => document.querySelector(s);
  const h = (t, a, ...k) => { const e = document.createElement(t);
    for (const [n, v] of Object.entries(a || {})) { if (v == null || v === false) continue;
      if (n === "class") e.className = v; else if (n.startsWith("on")) e.addEventListener(n.slice(2), v); else e.setAttribute(n, v === true ? "" : v); }
    for (const c of k.flat(9)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); } return e; };
  const norm = Sh.norm, digits = s => String(s || "").replace(/\D/g, "");
  const yes = v => /^(oui|yes|1|true|vrai)$/i.test(String(v || "").trim());
  const no = v => /^(non|no|0|false|faux)$/i.test(norm(v));
  const today = () => new Date().toISOString().slice(0, 10);
  const okUrl = u => /^(https:\/\/|assets\/|data\/)/i.test(u || "") ? u : "";
  function photoUrl(u) { u = (u || "").trim(); const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/); return m ? `https://lh3.googleusercontent.com/d/${m[1]}=w900` : okUrl(u); }
  const money = a => { const p = String(a.prix || "").trim(); if (!p) return "Prix sur demande"; const n = Number(p.replace(",", ".").replace(/\s*(mad|dh|dhs)$/i, "")); return isNaN(n) ? p : `${n} MAD` + (a.unite ? ` / ${a.unite}` : ""); };

  const DB = { articles: [], vendeurs: [], categories: [], bannieres: [], promos: [], annonces: [], reglages: [] };
  let V = {};
  const reg = k => (DB.reglages.find(r => r.cle === k) || {}).valeur || "";
  const adminNumber = () => digits(C.adminWhatsapp || reg("numero_admin"));
  const siteUrl = () => C.siteUrl || (location.origin + location.pathname);

  function derive() {
    const t = today();
    const vend = new Map(DB.vendeurs.filter(v => v.id && !no(v.actif)).map(v => [v.id, v]));
    const cats = DB.categories.filter(c => c.id).sort((a, b) => (+a.ordre || 99) - (+b.ordre || 99));
    const arts = DB.articles.filter(a => a.id && a.titre && norm(a.statut) === "publie" && (!a.date_publication || a.date_publication <= t) && (!a.date_expiration || a.date_expiration >= t) && vend.has(a.vendeur_id))
      .sort((a, b) => (b.date_publication || "").localeCompare(a.date_publication || "") || (a.id < b.id ? 1 : -1));
    V = { vend, cats, catMap: new Map(cats.map(c => [c.id, c])), arts, artMap: new Map(arts.map(a => [a.id, a])), partners: [...vend.values()].filter(v => yes(v.partenaire)) };
  }
  const isNew = a => a.date_publication && (Date.now() - Date.parse(a.date_publication)) < 7 * 864e5;
  const artsOf = vid => V.arts.filter(a => a.vendeur_id === vid);
  const toast = (m, ms = 2600) => { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => t.hidden = true, ms); };
  const wa = (num, msg) => `https://wa.me/${digits(num)}?text=${encodeURIComponent(msg)}`;

  /* ---------- composants ---------- */
  function card(a) {
    const v = V.vend.get(a.vendeur_id), img = photoUrl(a.photo);
    return h("article", { class: "card", tabindex: 0, role: "button", onclick: () => openArticle(a.id), onkeydown: e => e.key === "Enter" && openArticle(a.id) },
      h("div", { class: "ph" }, img ? h("img", { src: img, alt: a.titre, loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" }) : "🛍️",
        h("div", { class: "bdg" }, yes(a.promo) && h("b", { class: "p" }, "Promo"), isNew(a) && h("b", { class: "n" }, "Nouveau"))),
      h("div", { class: "cb" }, h("h3", {}, a.titre), h("div", { class: "pr" }, money(a), a.prix_barre && h("s", {}, a.prix_barre + " MAD")),
        h("div", { class: "vd" }, v.nom + (a.quartier ? " · " + a.quartier : ""))));
  }
  const grid = list => list.length ? h("div", { class: "grid" }, list.map(card)) : h("p", { class: "empty" }, "Rien pour le moment.");
  const rowOf = list => h("div", { class: "row" }, list.slice(0, 12).map(card));
  const sec = (t, link, href) => h("h2", { class: "sec" }, t, link && h("a", { href }, link));
  function vcard(v) {
    const logo = photoUrl(v.logo), n = artsOf(v.id).length;
    return h("div", { class: "vcard" },
      h("div", { class: "vhead" }, logo ? h("img", { class: "logo", src: logo, alt: "", loading: "lazy" }) : h("span", { class: "logo" }, "🏪"),
        h("div", {}, h("h3", {}, v.nom), h("small", {}, [v.quartier, n + " article" + (n > 1 ? "s" : "")].filter(Boolean).join(" · ")))),
      v.description && h("p", {}, v.description),
      h("div", { class: "btns" }, h("a", { class: "btn sm", href: `#/selection/${encodeURIComponent(v.id)}` }, "Voir ses articles"),
        v.whatsapp && h("a", { class: "btn sm wa", href: wa(v.whatsapp, `Bonjour ${v.nom}, je vous contacte via Kenitra pas cher.`), target: "_blank", rel: "noopener" }, "WhatsApp"),
        (v.telephone || v.whatsapp) && h("a", { class: "btn sm ghost", href: "tel:+" + digits(v.telephone || v.whatsapp) }, "Appeler")));
  }

  /* ---------- vues ---------- */
  let carTimer;
  function home() {
    const el = h("div", { class: "view" });
    el.append(h("div", { class: "hero" }, h("h1", {}, reg("slogan") || C.slogan), h("p", {}, "Annonces, produits et services de Kenitra et ses environs.")));
    let slides = DB.bannieres.filter(b => !no(b.actif) && (!b.date_debut || b.date_debut <= today()) && (!b.date_fin || b.date_fin >= today())).sort((a, b) => (+a.ordre || 9) - (+b.ordre || 9))
      .map(b => { const a = V.artMap.get(b.lien_article_id); return { img: photoUrl(b.image) || (a && photoUrl(a.photo)), t: b.titre || (a && a.titre) || "", s: b.sous_titre || "", id: a && a.id }; });
    if (!slides.length) slides = V.arts.filter(a => yes(a.a_la_une)).slice(0, 5).map(a => ({ img: photoUrl(a.photo), t: a.titre, s: money(a), id: a.id }));
    if (slides.length) {
      const track = h("div", { class: "track" }, slides.map(s => h("button", { class: "slide", type: "button", onclick: () => s.id ? openArticle(s.id) : (location.hash = "#/explorer") },
        s.img && h("img", { src: s.img, alt: s.t, referrerpolicy: "no-referrer" }), h("div", { class: "cap" }, h("b", {}, s.t), s.s && h("span", {}, s.s)))));
      const dots = h("div", { class: "dots" }, slides.map(() => h("i")));
      const setDot = () => { const w = track.scrollWidth / slides.length, i = Math.round(track.scrollLeft / w); [...dots.children].forEach((d, k) => d.classList.toggle("on", k === i)); };
      track.addEventListener("scroll", setDot, { passive: true }); setTimeout(setDot, 0);
      let paused = false; ["pointerdown", "touchstart", "mouseenter"].forEach(ev => track.addEventListener(ev, () => paused = true, { passive: true })); ["pointerup", "touchend", "mouseleave"].forEach(ev => track.addEventListener(ev, () => setTimeout(() => paused = false, 4000), { passive: true }));
      clearInterval(carTimer); if (slides.length > 1 && !matchMedia("(prefers-reduced-motion:reduce)").matches) carTimer = setInterval(() => {
        if (paused || !track.isConnected) return; const w = track.scrollWidth / slides.length, i = (Math.round(track.scrollLeft / w) + 1) % slides.length; track.scrollTo({ left: i * w, behavior: "smooth" }); }, 4000);
      el.append(h("div", { class: "car" }, track, dots));
    }
    const une = V.arts.filter(a => yes(a.a_la_une)); if (une.length) el.append(sec("⭐ À la une"), rowOf(une));
    const promos = V.arts.filter(a => yes(a.promo)); if (promos.length) el.append(sec("🔥 Promos"), rowOf(promos));
    el.append(sec("🆕 Nouveautés", "Tout voir", "#/explorer"), grid(V.arts.slice(0, 8)));
    if (V.partners.length) el.append(sec("🤝 Nos partenaires", "Voir tout", "#/selection"), h("div", { class: "vlist" }, V.partners.slice(0, 4).map(vcard)));
    el.append(h("div", { class: "cta-card" }, h("div", {}, h("b", {}, "Vous vendez quelque chose ?"), h("span", {}, "Envoyez vos articles, nous les publions pour vous.")), h("button", { class: "btn", type: "button", onclick: () => window.Sell && Sell.open() }, "Je veux vendre")));
    el.append(footer()); return el;
  }
  const footer = () => h("p", { class: "foot" }, "Kenitra pas cher · ", h("a", { href: "#", onclick: e => { e.preventDefault(); terms(); } }, "Conditions et confidentialité"));
  function selection() {
    const el = h("div", { class: "view" }, h("div", { class: "hero" }, h("h1", {}, "Sélection Kenitra pas cher"), h("p", {}, "Les entrepreneurs et entreprises partenaires.")));
    el.append(sec(""), V.partners.length ? h("div", { class: "vlist" }, V.partners.map(vcard)) : h("p", { class: "empty" }, "Bientôt des partenaires."));
    const others = [...V.vend.values()].filter(v => !yes(v.partenaire) && artsOf(v.id).length);
    if (others.length) el.append(sec("Autres vendeurs"), h("div", { class: "vlist" }, others.map(vcard)));
    return el.appendChild(footer()) && el;
  }
  function vendor(id) {
    const v = V.vend.get(id); if (!v) return selection();
    return h("div", { class: "view" }, h("p", {}, h("a", { href: "#/selection" }, "← Sélection")), h("div", { class: "vlist" }, vcard(v)), sec("Ses articles"), grid(artsOf(id)), footer());
  }
  function categories() {
    return h("div", { class: "view" }, h("div", { class: "hero" }, h("h1", {}, "Catégories")), sec(""),
      h("div", { class: "cats" }, V.cats.map(c => { const n = V.arts.filter(a => a.categorie === c.id).length;
        return h("a", { class: "cat", href: "#/categories/" + encodeURIComponent(c.id) }, h("span", { class: "ic" }, c.icone || "🛍️"), h("b", {}, c.nom), h("small", {}, n + " article" + (n > 1 ? "s" : ""))); })), footer());
  }
  function category(id) {
    const c = V.catMap.get(id); if (!c) return categories();
    const list = V.arts.filter(a => a.categorie === id), vids = [...new Set(list.map(a => a.vendeur_id))].map(i => V.vend.get(i));
    return h("div", { class: "view" }, h("p", {}, h("a", { href: "#/categories" }, "← Catégories")), h("div", { class: "hero" }, h("h1", {}, `${c.icone || ""} ${c.nom}`)),
      vids.length ? [sec("Entreprises et vendeurs"), h("div", { class: "chips" }, vids.map(v => h("a", { class: "chip", href: "#/selection/" + encodeURIComponent(v.id) }, v.nom)))] : null,
      sec("Articles"), grid(list), footer());
  }
  const ex = { q: "", cat: "", quartier: "", sort: "new", promo: false };
  function explore() {
    const res = h("div"), count = h("small", { class: "foot" });
    const upd = () => { let l = V.arts.filter(a => (!ex.cat || a.categorie === ex.cat) && (!ex.quartier || a.quartier === ex.quartier) && (!ex.promo || yes(a.promo)) &&
        (!ex.q || norm(a.titre + " " + a.description + " " + V.vend.get(a.vendeur_id).nom).includes(norm(ex.q))));
      if (ex.sort === "asc") l = l.slice().sort((a, b) => (parseFloat(a.prix) || 1e9) - (parseFloat(b.prix) || 1e9));
      res.replaceChildren(grid(l)); count.textContent = l.length + " résultat" + (l.length > 1 ? "s" : ""); };
    const sel = (key, opts, first) => { const s = h("select", { onchange: e => { ex[key] = e.target.value; upd(); } }, h("option", { value: "" }, first), opts.map(([v, t]) => h("option", { value: v }, t))); s.value = ex[key]; return s; };
    const q = h("input", { type: "search", id: "exq", placeholder: "Rechercher un article, un vendeur…", value: ex.q, oninput: e => { ex.q = e.target.value; upd(); } });
    const quartiers = [...new Set(V.arts.map(a => a.quartier).filter(Boolean))].sort();
    const sort = h("select", { onchange: e => { ex.sort = e.target.value; upd(); } }, h("option", { value: "new" }, "Plus récents"), h("option", { value: "asc" }, "Prix croissant")); sort.value = ex.sort;
    const promo = h("button", { class: "chip" + (ex.promo ? " on" : ""), type: "button", onclick: e => { ex.promo = !ex.promo; e.currentTarget.classList.toggle("on", ex.promo); upd(); } }, "🔥 Promos seulement");
    const el = h("div", { class: "view" }, h("div", { class: "hero" }, h("h1", {}, "Explorer")),
      h("div", { class: "bar" }, q, h("div", { class: "filters" }, sel("cat", V.cats.map(c => [c.id, c.nom]), "Toutes catégories"), sel("quartier", quartiers.map(x => [x, x]), "Tous quartiers")), h("div", { class: "filters" }, sort, promo)), count, res, footer());
    upd(); return el;
  }
  const prefs = (() => { try { return JSON.parse(localStorage.getItem("kpc:prefs")) || { all: true, promos: true, cats: {}, vendors: {} }; } catch (_) { return { all: true, promos: true, cats: {}, vendors: {} }; } })();
  const savePrefs = () => { localStorage.setItem("kpc:prefs", JSON.stringify(prefs)); window.Push && Push.sync(); };
  function alerts() {
    const sw = (label, get, set, sub) => h("label", { class: "sw" }, h("span", {}, h("b", {}, label), sub && h("small", { style: "display:block;color:var(--muted)" }, sub)), h("input", { type: "checkbox", checked: get() ? true : null, onchange: e => { set(e.target.checked); savePrefs(); } }));
    const news = DB.annonces.filter(a => !no(a.actif) && (a.titre || a.message)).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 8);
    const el = h("div", { class: "view" }, h("div", { class: "hero" }, h("h1", {}, "Alertes"), h("p", {}, "Recevez les nouveautés qui vous intéressent.")),
      h("div", { class: "set", id: "pushBox" }, h("div", { class: "sw" }, h("span", {}, h("b", {}, "Application"), h("small", { id: "installNote", style: "display:block;color:var(--muted)" }, "Installez Kenitra pas cher sur votre téléphone.")), h("button", { class: "btn sm", id: "btnInstall", type: "button", hidden: true }, "Installer")),
        h("div", { class: "sw" }, h("span", {}, h("b", {}, "Notifications"), h("small", { id: "pushNote", style: "display:block;color:var(--muted)" }, "Nouveaux arrivages et promos.")), h("button", { class: "btn sm", id: "btnPush", type: "button", hidden: true }, "Activer"))),
      sec("Ce que je veux recevoir"),
      h("div", { class: "set" }, sw("Toutes les nouveautés", () => prefs.all, v => prefs.all = v, "Désactivez pour choisir vos catégories et partenaires"), sw("Les promotions", () => prefs.promos, v => prefs.promos = v)),
      sec("Par catégorie"), h("div", { class: "set" }, V.cats.map(c => sw(`${c.icone || ""} ${c.nom}`, () => prefs.cats[c.id], v => prefs.cats[c.id] = v))),
      V.partners.length ? [sec("Par partenaire"), h("div", { class: "set" }, V.partners.map(p => sw(p.nom, () => prefs.vendors[p.id], v => prefs.vendors[p.id] = v)))] : null,
      news.length ? [sec("Actualités"), h("div", { class: "news" }, news.map(n => h("div", {}, h("small", {}, [n.date, n.type].filter(Boolean).join(" · ")), h("b", {}, n.titre), n.message && h("span", {}, n.message))))] : null,
      h("div", { class: "cta-card" }, h("div", {}, h("b", {}, "Vous vendez ?"), h("span", {}, "Proposez vos articles en 2 minutes.")), h("button", { class: "btn", type: "button", onclick: () => window.Sell && Sell.open() }, "Je veux vendre")),
      adminNumber() ? h("p", { class: "foot" }, h("a", { href: wa(adminNumber(), "Bonjour, j'ai une question sur Kenitra pas cher."), target: "_blank", rel: "noopener" }, "Contacter l'administrateur")) : null, footer());
    setTimeout(() => document.dispatchEvent(new Event("kpc:alerts")), 0); return el;
  }

  /* ---------- fiche article ---------- */
  function openArticle(id) { if (location.hash !== "#/article/" + id) location.hash = "#/article/" + encodeURIComponent(id); }
  const favs = () => { try { return JSON.parse(localStorage.getItem("kpc:favs")) || []; } catch (_) { return []; } };
  function showArticle(id) {
    const a = V.artMap.get(id), p = $("#pArticle"); if (!a) { toast("Cet article n'est plus disponible."); location.hash = lastBase; return; }
    const v = V.vend.get(a.vendeur_id), img = photoUrl(a.photo), link = siteUrl() + "#/article/" + a.id;
    const msg = `Bonjour, je suis intéressé(e) par « ${a.titre} » (${money(a)}) vu sur Kenitra pas cher : ${link}`;
    const fav = h("button", { class: "btn ghost sm", type: "button" }), setFav = () => fav.textContent = favs().includes(a.id) ? "♥ Favori" : "♡ Favori";
    fav.onclick = () => { let f = favs(); f = f.includes(a.id) ? f.filter(x => x !== a.id) : [...f, a.id]; localStorage.setItem("kpc:favs", JSON.stringify(f)); setFav(); }; setFav();
    p.replaceChildren(h("button", { class: "x", type: "button", "aria-label": "Fermer", onclick: closeBtn }, "×"),
      img ? h("img", { class: "big", src: img, alt: a.titre, referrerpolicy: "no-referrer" }) : h("div", { class: "big ph" }, "🛍️"),
      h("div", { class: "det" }, h("h2", {}, a.titre), h("div", { class: "pr" }, money(a), a.prix_barre && h("s", {}, a.prix_barre + " MAD")),
        h("div", { class: "meta" }, a.quartier && h("span", {}, "📍 " + a.quartier), V.catMap.get(a.categorie) && h("span", {}, V.catMap.get(a.categorie).nom), a.date_publication && h("span", {}, "🗓️ " + a.date_publication)),
        a.description && h("p", {}, a.description),
        h("p", { style: "margin:6px 0" }, "Vendeur : ", h("a", { href: "#/selection/" + encodeURIComponent(v.id) }, h("b", {}, v.nom))),
        h("div", { class: "btns" }, v.whatsapp && h("a", { class: "btn wa", href: wa(v.whatsapp, msg), target: "_blank", rel: "noopener" }, "💬 Commander / Contacter"),
          (v.telephone || v.whatsapp) && h("a", { class: "btn ghost", href: "tel:+" + digits(v.telephone || v.whatsapp) }, "📞 Appeler")),
        h("div", { class: "btns", style: "margin-top:10px" }, fav,
          h("button", { class: "btn ghost sm", type: "button", onclick: async () => { try { if (navigator.share) await navigator.share({ title: a.titre, text: `${a.titre} – ${money(a)}`, url: link }); else { await navigator.clipboard.writeText(link); toast("Lien copié"); } } catch (_) {} } }, "↗ Partager"),
          adminNumber() && h("a", { class: "btn ghost sm", href: wa(adminNumber(), `Signalement Kenitra pas cher : ${a.titre} ${link}`), target: "_blank", rel: "noopener" }, "⚠ Signaler"))));
    $("#mArticle").hidden = false; document.body.style.overflow = "hidden";
  }
  const closeBtn = () => { location.hash = lastBase; };
  function closeArticle() { $("#mArticle").hidden = true; if ($("#mSell").hidden) document.body.style.overflow = ""; }
  $("#mArticle").addEventListener("click", e => { if (e.target.id === "mArticle") closeBtn(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { if (!$("#mArticle").hidden) closeBtn(); } });

  /* ---------- infos, conditions, promo ---------- */
  function info(title, nodes) { $("#pInfo").replaceChildren(h("h2", {}, title), nodes, h("div", { class: "btns", style: "justify-content:center;margin-top:14px" }, h("button", { class: "btn sm", type: "button", onclick: () => $("#mInfo").hidden = true }, "Fermer"))); $("#mInfo").hidden = false; }
  function terms() { info("Conditions et confidentialité", h("div", { style: "text-align:left;font-size:14px;color:var(--muted)" },
    h("p", {}, "Kenitra pas cher publie des annonces envoyées par des vendeurs. Nous ne sommes pas partie à la vente : vérifiez le produit ou le service avant de payer."),
    h("p", {}, "Sont interdits : produits illégaux, contrefaçons, armes, médicaments sur ordonnance, contenus trompeurs ou offensants. Les annonces peuvent être refusées ou retirées."),
    h("p", {}, "Données : ce site ne crée pas de compte. Les informations que vous envoyez pour vendre (nom, WhatsApp, photos) sont utilisées pour publier votre annonce et vous contacter. Pour retirer une annonce, écrivez à l'administrateur."),
    h("p", {}, "Les notifications sont gérées par OneSignal et peuvent être désactivées à tout moment dans votre navigateur."))); }
  function promoPopup() {
    const t = today(), p = DB.promos.find(x => !no(x.actif) && x.titre && (!x.date_debut || x.date_debut <= t) && (!x.date_fin || x.date_fin >= t));
    if (!p || localStorage.getItem("kpc:promo:" + p.id) === t) return;
    setTimeout(() => { if (!$("#mArticle").hidden || !$("#mSell").hidden) return; localStorage.setItem("kpc:promo:" + p.id, t);
      const a = V.artMap.get(p.lien_article_id), img = photoUrl(p.image) || (a && photoUrl(a.photo));
      $("#pPromo").replaceChildren(h("button", { class: "x", type: "button", onclick: () => $("#mPromo").hidden = true }, "×"), img && h("img", { src: img, alt: "", style: "width:100%;border-radius:16px;margin-bottom:12px", referrerpolicy: "no-referrer" }),
        h("h2", {}, "🔥 " + p.titre), p.message && h("p", { style: "color:var(--muted)" }, p.message),
        a && h("button", { class: "btn", type: "button", onclick: () => { $("#mPromo").hidden = true; openArticle(a.id); } }, "Voir l'offre"));
      $("#mPromo").hidden = false; }, 1800);
  }
  $("#mPromo").addEventListener("click", e => { if (e.target.id === "mPromo") e.target.hidden = true; });
  $("#mInfo").addEventListener("click", e => { if (e.target.id === "mInfo") e.target.hidden = true; });

  /* ---------- routeur ---------- */
  let curKey = "", lastBase = "#/accueil", promoShown = false;
  function render(force) {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent), [p0 = "accueil", p1] = parts;
    if (p0 === "article") { if (!curKey) { curKey = "accueil"; mount(home(), "accueil"); } showArticle(p1); return; }
    closeArticle(); const key = parts.join("/") || "accueil"; lastBase = "#/" + key;
    if (key === curKey && !force) return; curKey = key; clearInterval(carTimer);
    const y = force ? scrollY : 0;
    const view = { accueil: home, selection: () => p1 ? vendor(p1) : selection(), categories: () => p1 ? category(p1) : categories(), explorer: explore, alertes: alerts }[p0] || home;
    mount(view(), p0); scrollTo(0, y);
    if (p0 === "accueil" && !promoShown) { promoShown = true; promoPopup(); }
  }
  function mount(node, tab) { $("#app").replaceChildren(node); document.querySelectorAll(".tabs a").forEach(a => a.classList.toggle("on", a.dataset.t === (V.cats && ["accueil", "selection", "categories", "explorer", "alertes"].includes(tab) ? tab : "accueil"))); document.dispatchEvent(new Event("kpc:rendered")); }
  addEventListener("hashchange", () => render());
  $("#btnSearch").onclick = () => { location.hash = "#/explorer"; setTimeout(() => { const q = $("#exq"); q && q.focus(); }, 200); };
  $("#sellFab").onclick = () => window.Sell && Sell.open();

  /* ---------- chargement des données ---------- */
  const setTable = (n, rows) => { if (rows) DB[n] = rows; };
  async function init() {
    let seeded = false;
    for (const n of Object.keys(DB)) { const c = C.sheets[n] ? Sh.cached(n) : null; if (c) { DB[n] = c; seeded = true; } }
    if (!seeded) { try { const s = await (await fetch(C.seedUrl)).json(); Object.keys(DB).forEach(n => DB[n] = s[n] || []); } catch (_) {} }
    derive(); render(true);
    const live = Object.keys(DB).filter(n => C.sheets[n]);
    if (live.length) { const rs = await Promise.all(live.map(n => Sh.table(n, C.sheets[n]))); let ch = false; live.forEach((n, i) => { if (rs[i]) { DB[n] = rs[i]; ch = true; } }); if (ch) { derive(); render(true); } }
  }
  window.App = { h, $, toast, wa, adminNumber, digits, info, terms, get V() { return V; }, prefs, siteUrl, go: x => location.hash = x, photoUrl };
  init();
})();
