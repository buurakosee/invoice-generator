// Hesaplama ve "yazıyla tutar" yardımcıları (DOM'dan bağımsız, test edilebilir)

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Satırlardan toplamları hesaplar.
 * İskonto yüzdesi her satıra uygulanır, KDV iskontolu tutar üzerinden, oran bazında hesaplanır.
 */
function calcTotals(items, discountPct = 0) {
  const d = Math.min(Math.max(Number(discountPct) || 0, 0), 100) / 100;
  let sub = 0, discount = 0;
  const vat = {};
  for (const it of items) {
    const line = round2((Number(it.qty) || 0) * (Number(it.price) || 0));
    const disc = round2(line * d);
    const net = round2(line - disc);
    const rate = Number(it.vat) || 0;
    sub += line;
    discount += disc;
    vat[rate] = round2((vat[rate] || 0) + round2((net * rate) / 100));
  }
  sub = round2(sub);
  discount = round2(discount);
  const net = round2(sub - discount);
  const vatTotal = round2(Object.values(vat).reduce((a, b) => a + b, 0));
  return { sub, discount, net, vat, vatTotal, total: round2(net + vatTotal) };
}

const ONES = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const SCALES = ["", "bin", "milyon", "milyar", "trilyon"];

function belowThousand(n) {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), o = n % 10;
  return [h > 1 ? ONES[h] : "", h ? "yüz" : "", TENS[t], ONES[o]].filter(Boolean).join(" ");
}

function intToWordsTR(n) {
  if (n === 0) return "sıfır";
  const parts = [];
  let i = 0;
  while (n > 0) {
    const g = n % 1000;
    if (g) {
      let w = belowThousand(g);
      if (i === 1 && g === 1) w = ""; // "bir bin" değil "bin"
      parts.unshift([w, SCALES[i]].filter(Boolean).join(" "));
    }
    n = Math.floor(n / 1000);
    i++;
  }
  return parts.join(" ");
}

const CURRENCY_NAMES = {
  TRY: ["Türk Lirası", "Kuruş"],
  USD: ["Amerikan Doları", "Sent"],
  EUR: ["Avro", "Sent"],
  GBP: ["İngiliz Sterlini", "Peni"],
};

function amountToWordsTR(amount, currency = "TRY") {
  const [major, minor] = CURRENCY_NAMES[currency] || CURRENCY_NAMES.TRY;
  amount = round2(Math.abs(Number(amount) || 0));
  const whole = Math.floor(amount);
  const cents = Math.round((amount - whole) * 100);
  const out = [];
  if (whole > 0 || cents === 0) out.push(`${intToWordsTR(whole)} ${major}`);
  if (cents > 0) out.push(`${intToWordsTR(cents)} ${minor}`);
  return "Yalnız " + out.join(" ");
}

if (typeof module !== "undefined") module.exports = { round2, calcTotals, intToWordsTR, amountToWordsTR };
