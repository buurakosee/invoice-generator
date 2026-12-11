(() => {
  const $ = (id) => document.getElementById(id);
  const DOCS_KEY = "invoice:docs:v1", CO_KEY = "invoice:company:v1";
  const PREFIX = { teklif: "TKF", fatura: "FTR", proforma: "PRF" };
  const TITLE = { teklif: "TEKLİF", fatura: "FATURA", proforma: "PROFORMA FATURA" };
  const VAT_RATES = [0, 1, 10, 20];

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nl = (s) => esc(s).replace(/\n/g, "<br>");
  const localISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return localISO(d); };
  const fmtDate = (iso) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("tr-TR") : "");
  const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } };

  let company = { name: "", taxInfo: "", address: "", phone: "", email: "", iban: "", logo: "", ...load(CO_KEY, {}) };
  let docs = load(DOCS_KEY, []);
  let doc;

  const saveCompany = () => localStorage.setItem(CO_KEY, JSON.stringify(company));
  const saveDocs = () => localStorage.setItem(DOCS_KEY, JSON.stringify(docs));

  function nextNo(type) {
    const p = `${PREFIX[type]}-${new Date().getFullYear()}-`;
    const max = docs.map((d) => d.no).filter((n) => n && n.startsWith(p))
      .map((n) => parseInt(n.slice(p.length), 10) || 0).reduce((a, b) => Math.max(a, b), 0);
    return p + String(max + 1).padStart(3, "0");
  }

  function blank(type = "teklif") {
    const date = localISO();
    return {
      id: uid(), type, no: nextNo(type), date, due: addDays(date, type === "teklif" ? 15 : 30), currency: "TRY",
      customer: { name: "", taxInfo: "", address: "", email: "" },
      items: [{ desc: "", qty: 1, unit: "adet", price: 0, vat: 20 }],
      discount: 0, notes: "",
    };
  }

  // data-bind yolunu (ör. "customer.name", "company.iban", "notes") nesne+anahtar çiftine çevirir
  function ref(path) {
    const p = path.split(".");
    const key = p.pop();
    const o = p[0] === "company" ? company : p[0] === "customer" ? doc.customer : doc;
    return [o, key];
  }

  function fillEditor() {
    document.querySelectorAll("[data-bind]").forEach((el) => {
      const [o, k] = ref(el.dataset.bind);
      el.value = o[k] ?? "";
    });
    $("due-label").textContent = doc.type === "teklif" ? "Geçerlilik Tarihi" : "Vade Tarihi";
    renderItems();
    renderDocs();
    renderPreview();
  }

  function renderItems() {
    $("items").innerHTML = doc.items.map((it, i) => {
      const rates = [...new Set([...VAT_RATES, Number(it.vat) || 0])].sort((a, b) => a - b);
      return `<div class="item">
        <button class="del" data-del="${i}" type="button">Sil ✕</button>
        <label>Açıklama<input data-i="${i}" data-k="desc" value="${esc(it.desc)}"></label>
        <div class="row">
          <label>Miktar<input type="number" step="any" min="0" data-i="${i}" data-k="qty" value="${esc(it.qty)}"></label>
          <label>Birim<input data-i="${i}" data-k="unit" value="${esc(it.unit)}"></label>
          <label>Birim Fiyat<input type="number" step="0.01" min="0" data-i="${i}" data-k="price" value="${esc(it.price)}"></label>
          <label>KDV %<select data-i="${i}" data-k="vat">${rates.map((r) => `<option value="${r}" ${r === Number(it.vat) ? "selected" : ""}>${r}</option>`).join("")}</select></label>
        </div></div>`;
    }).join("");
  }

  function renderPreview() {
    const money = (n) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: doc.currency }).format(n);
    const t = calcTotals(doc.items, doc.discount);
    const c = company, cu = doc.customer;
    const vatRows = Object.keys(t.vat).map(Number).filter((r) => r > 0).sort((a, b) => a - b)
      .map((r) => `<div><span>KDV %${r}</span><span>${money(t.vat[r])}</span></div>`).join("") ||
      `<div><span>KDV</span><span>${money(0)}</span></div>`;
    const logo = c.logo && c.logo.startsWith("data:image/") ? `<img class="logo" src="${esc(c.logo)}" alt="">` : "";
    const dueLabel = doc.type === "teklif" ? "Geçerlilik" : "Vade";

    $("doc").innerHTML = `
      <div class="head">
        <div>${logo}<div class="co-name">${esc(c.name) || "Firma Adı"}</div>
          <div class="small">${nl(c.taxInfo)}${c.taxInfo && c.address ? "<br>" : ""}${nl(c.address)}
          ${c.phone || c.email ? `<br>${esc(c.phone)}${c.phone && c.email ? " · " : ""}${esc(c.email)}` : ""}</div></div>
        <div class="meta"><div class="title">${TITLE[doc.type]}</div>
          <div class="small"><b>No:</b> ${esc(doc.no)}<br><b>Tarih:</b> ${fmtDate(doc.date)}<br><b>${dueLabel}:</b> ${fmtDate(doc.due)}</div></div>
      </div>
      <div class="parties"><div class="label">Sayın</div>
        <div><b>${esc(cu.name) || "—"}</b></div>
        <div class="small">${nl(cu.taxInfo)}${cu.taxInfo && cu.address ? "<br>" : ""}${nl(cu.address)}${cu.email ? `<br>${esc(cu.email)}` : ""}</div></div>
      <table><thead><tr><th>#</th><th>Açıklama</th><th class="r">Miktar</th><th class="r">Birim Fiyat</th><th class="r">KDV</th><th class="r">Tutar</th></tr></thead><tbody>
        ${doc.items.map((it, i) => `<tr><td>${i + 1}</td><td>${nl(it.desc)}</td>
          <td class="r">${esc(it.qty)} ${esc(it.unit)}</td><td class="r">${money(Number(it.price) || 0)}</td>
          <td class="r">%${Number(it.vat) || 0}</td><td class="r">${money(round2((Number(it.qty) || 0) * (Number(it.price) || 0)))}</td></tr>`).join("")}
      </tbody></table>
      <div class="totals">
        <div><span>Ara Toplam</span><span>${money(t.sub)}</span></div>
        ${t.discount > 0 ? `<div><span>İskonto (%${Number(doc.discount) || 0})</span><span>−${money(t.discount)}</span></div>
        <div><span>İskontolu Tutar</span><span>${money(t.net)}</span></div>` : ""}
        ${vatRows}
        <div class="grand"><span>GENEL TOPLAM</span><span>${money(t.total)}</span></div>
      </div>
      <div class="words">${esc(amountToWordsTR(t.total, doc.currency))}</div>
      ${doc.notes || c.iban ? `<div class="notes">${doc.notes ? `<div>${nl(doc.notes)}</div>` : ""}${c.iban ? `<div style="margin-top:.4rem"><b>IBAN / Banka:</b> ${esc(c.iban)}</div>` : ""}</div>` : ""}
      <div class="sign"><div>Hazırlayan${c.name ? ` — ${esc(c.name)}` : ""}</div><div>Onay / Kaşe — İmza</div></div>`;
    document.title = `${TITLE[doc.type]} ${doc.no}`;
  }

  function renderDocs() {
    const list = [...docs].sort((a, b) => b.savedAt - a.savedAt);
    $("docs").innerHTML = list.length ? list.map((d) => {
      const total = calcTotals(d.items, d.discount).total;
      const money = new Intl.NumberFormat("tr-TR", { style: "currency", currency: d.currency }).format(total);
      return `<div class="doc-row"><span title="${esc(d.no)}">${esc(d.no)} · ${esc(d.customer.name) || "-"} · ${money}</span>
        <button data-open="${d.id}" type="button">Aç</button><button data-dup="${d.id}" type="button">Kopya</button>
        <button class="x" data-rm="${d.id}" type="button">Sil</button></div>`;
    }).join("") : `<div class="note" style="margin:0">Henüz kayıtlı belge yok.</div>`;
  }

  const flash = (btn, text) => { const o = btn.textContent; btn.textContent = text; setTimeout(() => (btn.textContent = o), 1200); };

  // ---- olaylar ----
  document.querySelector(".editor").addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.bind) {
      const [o, k] = ref(el.dataset.bind);
      o[k] = el.value;
      if (el.dataset.bind === "type") {
        if (/^[A-Z]{3}-\d{4}-\d{3}$/.test(doc.no)) doc.no = nextNo(doc.type);
        $("due-label").textContent = doc.type === "teklif" ? "Geçerlilik Tarihi" : "Vade Tarihi";
        document.querySelector('[data-bind="no"]').value = doc.no;
      }
      if (el.dataset.bind.startsWith("company.")) saveCompany();
    } else if (el.dataset.k !== undefined) {
      doc.items[+el.dataset.i][el.dataset.k] = el.value;
    } else return;
    renderPreview();
  });

  $("items").addEventListener("click", (e) => {
    if (e.target.dataset.del === undefined) return;
    doc.items.splice(+e.target.dataset.del, 1);
    if (!doc.items.length) doc.items.push({ desc: "", qty: 1, unit: "adet", price: 0, vat: 20 });
    renderItems(); renderPreview();
  });

  $("add-item").addEventListener("click", () => {
    doc.items.push({ desc: "", qty: 1, unit: "adet", price: 0, vat: 20 });
    renderItems(); renderPreview();
  });

  $("btn-new").addEventListener("click", () => { doc = blank(doc.type); fillEditor(); });

  $("btn-save").addEventListener("click", (e) => {
    doc.savedAt = Date.now();
    const copy = JSON.parse(JSON.stringify(doc));
    const i = docs.findIndex((d) => d.id === doc.id);
    i >= 0 ? (docs[i] = copy) : docs.unshift(copy);
    saveDocs(); renderDocs(); flash(e.currentTarget, "✓ Kaydedildi");
  });

  $("btn-print").addEventListener("click", () => window.print());

  $("docs").addEventListener("click", (e) => {
    const { open, dup, rm } = e.target.dataset;
    if (open) { doc = JSON.parse(JSON.stringify(docs.find((d) => d.id === open))); fillEditor(); window.scrollTo(0, 0); }
    if (dup) {
      doc = JSON.parse(JSON.stringify(docs.find((d) => d.id === dup)));
      doc.id = uid(); doc.no = nextNo(doc.type); doc.date = localISO(); delete doc.savedAt;
      fillEditor();
    }
    if (rm && confirm("Bu belge silinsin mi?")) { docs = docs.filter((d) => d.id !== rm); saveDocs(); renderDocs(); }
  });

  // Logo: küçültüp localStorage'a sığacak şekilde sakla
  $("logo").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 400 / img.width);
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      company.logo = cv.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.85);
      saveCompany(); renderPreview();
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
    e.target.value = "";
  });
  $("logo-clear").addEventListener("click", () => { company.logo = ""; saveCompany(); renderPreview(); });

  $("btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ version: 1, company, docs }, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `teklif-fatura-yedek-${localISO()}.json` });
    a.click(); URL.revokeObjectURL(a.href);
  });

  $("import").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.docs)) throw new Error("docs yok");
      const ids = new Set(docs.map((d) => d.id));
      let added = 0;
      for (const d of data.docs) {
        if (d && d.id && Array.isArray(d.items) && d.customer && !ids.has(d.id)) { docs.push(d); added++; }
      }
      if (data.company && typeof data.company === "object") company = { ...company, ...data.company };
      saveDocs(); saveCompany(); fillEditor();
      alert(`${added} belge içe aktarıldı.`);
    } catch { alert("Geçersiz yedek dosyası."); }
  });

  doc = blank("teklif");
  fillEditor();
})();
