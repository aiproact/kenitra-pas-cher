/* Lecture des onglets Google Sheet publiés en CSV */
(() => {
  const norm = s => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  function parseCSV(text) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    const head = (rows.shift() || []).map(norm);
    return rows.filter(r => r.some(v => v.trim() !== "")).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
  }
  async function table(name, url) {
    const key = "kpc:" + name;
    try { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw 0; const rows = parseCSV(await r.text()); localStorage.setItem(key, JSON.stringify(rows)); return rows; }
    catch (e) { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } }
  }
  const cached = name => { try { return JSON.parse(localStorage.getItem("kpc:" + name)); } catch (_) { return null; } };
  window.Sheets = { parseCSV, table, cached, norm };
})();
