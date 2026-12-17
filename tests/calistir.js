#!/usr/bin/env node
/*
 * Testleri terminalde çalıştırır:  node tests/calistir.js
 * Tarayıcıdaki dosyaları değiştirmeden yükler; bağımlılık gerekmez.
 * Bir test başarısız olursa çıkış kodu 1 olur.
 */
const path = require("path");
const kok = path.join(__dirname, "..");

global.window = globalThis;
require(path.join(kok, "data", "sentetik_veri.js"));
require(path.join(kok, "js", "model.js"));
require(path.join(__dirname, "model-testleri.js"));

const { sonuclar, gecen, kalan, toplam } = window.NobetciTestleri.calistir();

let grup = null;
for (const s of sonuclar) {
  if (s.grup !== grup) {
    grup = s.grup;
    console.log("\n" + grup);
  }
  console.log(`  ${s.gecti ? "✔" : "✘"} ${s.ad}`);
  if (!s.gecti) console.log(`      → ${s.hata}`);
}
console.log(`\n${gecen}/${toplam} test geçti${kalan ? `, ${kalan} test başarısız` : ""}.`);
process.exit(kalan ? 1 : 0);
