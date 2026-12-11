const assert = require("assert");
const { calcTotals, intToWordsTR, amountToWordsTR, round2 } = require("../calc.js");

// --- yazıyla ---
assert.strictEqual(intToWordsTR(0), "sıfır");
assert.strictEqual(intToWordsTR(1), "bir");
assert.strictEqual(intToWordsTR(101), "yüz bir");
assert.strictEqual(intToWordsTR(1000), "bin");
assert.strictEqual(intToWordsTR(1001), "bin bir");
assert.strictEqual(intToWordsTR(2000), "iki bin");
assert.strictEqual(intToWordsTR(11250), "on bir bin iki yüz elli");
assert.strictEqual(intToWordsTR(1000000), "bir milyon");
assert.strictEqual(intToWordsTR(2500300), "iki milyon beş yüz bin üç yüz");
assert.strictEqual(amountToWordsTR(1234.56), "Yalnız bin iki yüz otuz dört Türk Lirası elli altı Kuruş");
assert.strictEqual(amountToWordsTR(1000), "Yalnız bin Türk Lirası");
assert.strictEqual(amountToWordsTR(0.5), "Yalnız elli Kuruş");
assert.strictEqual(amountToWordsTR(0), "Yalnız sıfır Türk Lirası");
assert.strictEqual(amountToWordsTR(10, "EUR"), "Yalnız on Avro");

// --- toplamlar ---
let t = calcTotals([{ qty: 2, price: 1000, vat: 20 }]);
assert.deepStrictEqual([t.sub, t.vatTotal, t.total], [2000, 400, 2400]);

// iskonto: %10 -> net 1800, KDV 360, toplam 2160
t = calcTotals([{ qty: 2, price: 1000, vat: 20 }], 10);
assert.deepStrictEqual([t.sub, t.discount, t.net, t.vatTotal, t.total], [2000, 200, 1800, 360, 2160]);

// karışık KDV oranları ayrı toplanır
t = calcTotals([{ qty: 1, price: 100, vat: 20 }, { qty: 1, price: 100, vat: 10 }, { qty: 1, price: 50, vat: 20 }]);
assert.deepStrictEqual(t.vat, { 10: 10, 20: 30 });
assert.strictEqual(t.total, 290);

// kayan nokta tuzağı: 0.1 + 0.2
t = calcTotals([{ qty: 3, price: 0.1, vat: 0 }, { qty: 1, price: 0.2, vat: 0 }]);
assert.strictEqual(t.total, 0.5);

// geçersiz/boş girdiler
t = calcTotals([{ qty: "", price: "abc", vat: "x" }], 150);
assert.strictEqual(t.total, 0);
assert.strictEqual(round2(1.005), 1.01);

console.log("Tüm testler geçti ✓");
