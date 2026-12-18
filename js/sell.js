/* Formulaire « Je veux vendre » : envoie les articles au Sheet admin via Google Apps Script */
(() => {
  "use strict";
  const A = window.App, C = window.KPC, { h, $, toast } = A, MAX = C.maxPhotos || 10;
  let items = [], form = {};
  const WA_RE = /^(\+?212|0)[5-7]\d{8}$/;

  async function compress(file) {
    const bmp = await createImageBitmap(file), s = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.72);
  }
  function open() { items = [newItem()]; form = {}; build(); $("#mSell").hidden = false; document.body.style.overflow = "hidden"; }
  function close() { $("#mSell").hidden = true; document.body.style.overflow = ""; }
  const newItem = () => ({ photo: "", titre: "", prix: "", description: "" });

  function itemUI(it, i, list) {
    const prev = h("img", { alt: "", src: it.photo || "data:image/gif;base64,R0lGODlhAQABAAAAACw=" });
    const file = h("input", { type: "file", accept: "image/*", style: "display:none", onchange: async e => {
      const f = e.target.files[0]; if (!f) return; try { it.photo = await compress(f); prev.src = it.photo; } catch (_) { toast("Photo illisible. Essayez une photo JPG ou PNG."); } } });
    return h("div", { class: "item" },
      items.length > 1 && h("button", { class: "rm", type: "button", onclick: () => { items.splice(i, 1); render(); } }, "Retirer"),
      h("div", { class: "pick" }, prev, h("button", { class: "btn ghost sm", type: "button", onclick: () => file.click() }, "📷 Photo de l'article"), file),
      h("input", { type: "text", placeholder: "Nom de l'article *", maxlength: 80, value: it.titre, oninput: e => it.titre = e.target.value }),
      h("input", { type: "text", placeholder: "Prix (ex. 150 MAD) ou « à discuter »", maxlength: 30, value: it.prix, oninput: e => it.prix = e.target.value }),
      h("textarea", { placeholder: "Description (état, taille, quantité…)", maxlength: 500, oninput: e => it.description = e.target.value }, it.description));
  }
  let listBox, addBtn;
  function render() { listBox.replaceChildren(...items.map(itemUI)); addBtn.hidden = items.length >= MAX; addBtn.textContent = `＋ Ajouter un article (${items.length}/${MAX})`; }

  function build() {
    const p = $("#pSell"), cats = A.V.cats || [];
    const inp = (k, ph, type = "text", extra = {}) => h("input", { type, placeholder: ph, value: form[k] || "", oninput: e => form[k] = e.target.value, ...extra });
    const sel = h("select", { onchange: e => form.categorie = e.target.value }, h("option", { value: "" }, "Choisir une catégorie *"), cats.map(c => h("option", { value: c.id }, c.nom)));
    listBox = h("div"); addBtn = h("button", { class: "btn ghost", type: "button", onclick: () => { if (items.length < MAX) { items.push(newItem()); render(); } } });
    const consent = h("input", { type: "checkbox", id: "okc" });
    const send = h("button", { class: "btn", type: "button", style: "width:100%;margin-top:14px" }, "Envoyer mes articles");
    send.onclick = () => submit(send, consent);
    p.replaceChildren(h("button", { class: "x", type: "button", "aria-label": "Fermer", onclick: close }, "×"),
      h("div", { class: "form" }, h("h2", {}, "Je veux vendre"), h("small", {}, `Envoyez jusqu'à ${MAX} articles. L'administrateur les vérifie puis les publie sur Kenitra pas cher.`),
        h("label", {}, "Votre nom *"), inp("nom", "Prénom et nom", "text", { maxlength: 60 }),
        h("label", {}, "Nom de votre boutique ou entreprise (facultatif)"), inp("boutique", "Ex. Alpha Rice", "text", { maxlength: 60 }),
        h("label", {}, "Numéro WhatsApp *"), inp("whatsapp", "06 12 34 56 78", "tel", { maxlength: 20, inputmode: "tel" }),
        h("label", {}, "Quartier / ville"), inp("quartier", "Ex. Centre-ville, Maamora…", "text", { maxlength: 40 }),
        h("label", {}, "Catégorie *"), sel,
        h("label", {}, "Vos articles"), listBox, addBtn,
        h("input", { class: "hp", type: "text", tabindex: "-1", autocomplete: "off", "aria-hidden": "true", oninput: e => form.hp = e.target.value }),
        h("label", { style: "display:flex;gap:10px;align-items:flex-start;font-weight:400;margin-top:16px" }, consent, h("span", {}, "Je confirme que ces articles m'appartiennent, que les infos sont exactes et j'accepte les ", h("a", { href: "#", onclick: e => { e.preventDefault(); A.terms(); } }, "conditions"), ".")),
        send));
    render();
  }

  async function submit(btn, consent) {
    const wa = String(form.whatsapp || "").replace(/[\s.\-()]/g, "");
    if ((form.nom || "").trim().length < 2) return toast("Indiquez votre nom.");
    if (!WA_RE.test(wa)) return toast("Numéro WhatsApp invalide (ex. 0612345678).");
    if (!form.categorie) return toast("Choisissez une catégorie.");
    for (const [i, it] of items.entries()) { if (!it.photo) return toast(`Article ${i + 1} : ajoutez une photo.`); if ((it.titre || "").trim().length < 2) return toast(`Article ${i + 1} : indiquez le nom.`); }
    if (!consent.checked) return toast("Cochez la case de confirmation.");
    if (form.hp) return close();
    const log = (JSON.parse(localStorage.getItem("kpc:sub") || "[]")).filter(t => Date.now() - t < 864e5);
    if (log.length >= 3) return toast("Limite atteinte pour aujourd'hui. Réessayez demain.");
    if (!C.submitUrl) return A.info("Mode démonstration", h("p", {}, "Le formulaire n'est pas encore relié au Google Sheet de l'administrateur (voir ADMIN.md). Rien n'a été envoyé."));
    const ref = "KPC-" + Date.now().toString(36).toUpperCase();
    const payload = { v: 1, ref, hp: "", vendeur: { nom: form.nom.trim(), boutique: (form.boutique || "").trim(), whatsapp: wa.replace(/^\+?212/, "0"), quartier: (form.quartier || "").trim(), categorie: form.categorie }, articles: items.map(it => ({ titre: it.titre.trim(), prix: (it.prix || "").trim(), description: (it.description || "").trim(), photo: it.photo })) };
    btn.disabled = true; btn.textContent = "Envoi en cours…";
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 90000);
      await fetch(C.submitUrl, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload), signal: ctl.signal }); clearTimeout(t);
      log.push(Date.now()); localStorage.setItem("kpc:sub", JSON.stringify(log));
      $("#pSell").replaceChildren(h("button", { class: "x", type: "button", onclick: close }, "×"), h("div", { class: "form", style: "text-align:center;padding-top:60px" },
        h("div", { style: "font-size:54px" }, "✅"), h("h2", {}, "Merci, c'est envoyé !"),
        h("p", { style: "color:var(--muted)" }, "L'administrateur va vérifier vos articles puis les publier. Votre référence :"), h("p", {}, h("b", {}, ref)),
        A.adminNumber() ? h("a", { class: "btn wa", href: A.wa(A.adminNumber(), `Bonjour, j'ai envoyé ${items.length} article(s) sur Kenitra pas cher. Référence : ${ref}`), target: "_blank", rel: "noopener" }, "Prévenir l'admin sur WhatsApp") : null,
        h("p", {}, h("button", { class: "btn ghost", type: "button", onclick: close }, "Fermer"))));
    } catch (e) { btn.disabled = false; btn.textContent = "Envoyer mes articles"; toast("Envoi impossible. Vérifiez votre connexion et réessayez."); }
  }
  window.Sell = { open, close };
})();
