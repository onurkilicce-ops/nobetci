/*
 * Küçük, bağımlılıksız SVG grafik yardımcıları.
 * Her işaretin içinde <title> vardır: fareyle üzerine gelince değer görünür.
 * Her grafiğin altında "Tablo olarak göster" ile aynı veri tablo hâlinde verilir.
 */
(function () {
  const C = { ink: "#1b1f24", ink2: "#5b6470", grid: "#e6e9ee", axis: "#c9ced6", s1: "#257de0", s2: "#f47230", crit: "#c8302f", warn: "#b86e00", good: "#1f7a36", neutral: "#8a929c" };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pct = v => "%" + Math.round(v * 100); // Türkçe yazım: %86

  // Çizgi grafiği: aynı eksende birden çok seri (tek y ekseni)
  function cizgi({ etiketler, seriler, yMin = 0, yMax = 1, yBicim = pct, referanslar = [], yukseklik = 220, genislik = 560 }) {
    const sol = 44, sag = 16, ust = 14, alt = 28;
    const W = genislik - sol - sag, H = yukseklik - ust - alt;
    const x = i => sol + (etiketler.length === 1 ? W / 2 : (i * W) / (etiketler.length - 1));
    const y = v => ust + H - ((v - yMin) / (yMax - yMin)) * H;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => yMin + t * (yMax - yMin));
    let s = `<svg class="chart" viewBox="0 0 ${genislik} ${yukseklik}" role="img">`;
    ticks.forEach(t => {
      s += `<line x1="${sol}" x2="${sol + W}" y1="${y(t)}" y2="${y(t)}" stroke="${C.grid}"/>`;
      s += `<text x="${sol - 6}" y="${y(t) + 4}" font-size="11" text-anchor="end" fill="${C.ink2}">${esc(yBicim(t))}</text>`;
    });
    const adim = Math.ceil(etiketler.length / 8);
    etiketler.forEach((e, i) => {
      if (i % adim === 0 || i === etiketler.length - 1) s += `<text x="${x(i)}" y="${yukseklik - 8}" font-size="11" text-anchor="middle" fill="${C.ink2}">${esc(e)}</text>`;
    });
    referanslar.forEach(r => {
      s += `<line x1="${sol}" x2="${sol + W}" y1="${y(r.y)}" y2="${y(r.y)}" stroke="${r.renk || C.ink2}" stroke-dasharray="4 4" stroke-width="1.25"/>`;
      s += `<text x="${sol + 6}" y="${y(r.y) + 14}" font-size="11" fill="${C.ink2}">${esc(r.etiket)}</text>`;
    });
    seriler.forEach(sr => {
      const noktalar = sr.degerler.map((v, i) => v == null ? null : [x(i), y(v)]);
      const d = noktalar.filter(Boolean).map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join("");
      s += `<path d="${d}" fill="none" stroke="${sr.renk}" stroke-width="2" ${sr.kesikli ? 'stroke-dasharray="6 4"' : ""} stroke-linejoin="round"/>`;
      noktalar.forEach((p, i) => {
        if (!p) return;
        s += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${sr.renk}" stroke="#fff" stroke-width="2"><title>${esc(sr.ad)} · ${esc(etiketler[i])}: ${esc(yBicim(sr.degerler[i]))}</title></circle>`;
      });
    });
    return s + "</svg>";
  }

  // Yatay çubuk: kategori karşılaştırması, isteğe bağlı eşik çizgisi
  function yatayCubuk({ ogeler, max, esik, esikEtiket, bicim = v => v, satir = 30, genislik = 560, etiketGenislik = 190 }) {
    const sol = etiketGenislik, sag = 56, H = ogeler.length * satir + 24;
    const W = genislik - sol - sag;
    const x = v => sol + (v / max) * W;
    let s = `<svg class="chart" viewBox="0 0 ${genislik} ${H}" role="img">`;
    ogeler.forEach((o, i) => {
      const yy = 8 + i * satir;
      const renk = o.ihlal ? C.crit : C.s1;
      s += `<text x="${sol - 8}" y="${yy + 14}" font-size="12" text-anchor="end" fill="${C.ink}">${esc(o.etiket)}</text>`;
      s += `<rect x="${sol}" y="${yy + 4}" width="${Math.max(2, x(o.deger) - sol)}" height="14" rx="4" fill="${renk}"><title>${esc(o.etiket)}: ${esc(bicim(o.deger))}</title></rect>`;
      s += `<text x="${x(o.deger) + 6}" y="${yy + 15}" font-size="12" fill="${C.ink2}">${esc(bicim(o.deger))}${o.ihlal ? " ⚠" : ""}</text>`;
    });
    if (esik != null) {
      s += `<line x1="${x(esik)}" x2="${x(esik)}" y1="2" y2="${H - 18}" stroke="${C.ink2}" stroke-dasharray="4 4"/>`;
      s += `<text x="${x(esik)}" y="${H - 4}" font-size="11" text-anchor="middle" fill="${C.ink2}">${esc(esikEtiket)}</text>`;
    }
    return s + "</svg>";
  }

  // Adillik: alt grup duyarlılığı, genel değer ± tolerans bandı
  function adillik({ gruplar, genel, tolerans = 0.05, genislik = 560 }) {
    const sol = 130, sag = 90, satir = 28, H = gruplar.length * satir + 30;
    const lo = 0.45, hi = 0.8, W = genislik - sol - sag;
    const x = v => sol + ((v - lo) / (hi - lo)) * W;
    let s = `<svg class="chart" viewBox="0 0 ${genislik} ${H}" role="img">`;
    s += `<rect x="${x(genel - tolerans)}" y="4" width="${x(genel + tolerans) - x(genel - tolerans)}" height="${H - 30}" fill="#257de0" opacity="0.08"/>`;
    s += `<line x1="${x(genel)}" x2="${x(genel)}" y1="4" y2="${H - 26}" stroke="${C.s1}" stroke-width="1.25"/>`;
    [0.5, 0.6, 0.7, 0.8].forEach(t => s += `<text x="${x(t)}" y="${H - 8}" font-size="11" text-anchor="middle" fill="${C.ink2}">${pct(t)}</text>`);
    gruplar.forEach((g, i) => {
      const yy = 18 + i * satir;
      const ihlal = Math.abs(g.deger - genel) > tolerans + 1e-9;
      s += `<text x="${sol - 8}" y="${yy + 4}" font-size="12" text-anchor="end" fill="${C.ink}" font-weight="${g.grup === "Genel" ? 600 : 400}">${esc(g.grup)}</text>`;
      s += `<line x1="${sol}" x2="${sol + W}" y1="${yy}" y2="${yy}" stroke="${C.grid}"/>`;
      s += `<circle cx="${x(g.deger)}" cy="${yy}" r="5" fill="${ihlal ? C.crit : C.s1}" stroke="#fff" stroke-width="2"><title>${esc(g.grup)}: duyarlılık ${pct(g.deger)} (n=${g.n} olay)</title></circle>`;
      s += `<text x="${sol + W + 8}" y="${yy + 4}" font-size="11" fill="${ihlal ? C.crit : C.ink2}">${pct(g.deger)} · n=${g.n}${ihlal ? " ⚠" : ""}${g.n < 30 ? " *" : ""}</text>`;
    });
    return s + "</svg>";
  }

  // Kalibrasyon: tahmin edilen vs gözlenen, köşegen = mükemmel kalibrasyon
  function kalibrasyon({ noktalar, genislik = 300 }) {
    const p = 36, W = genislik - p - 12, H = W;
    const x = v => p + (v / 0.5) * W, y = v => 10 + H - (v / 0.5) * H;
    let s = `<svg class="chart" viewBox="0 0 ${genislik} ${H + 44}" role="img">`;
    [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach(t => {
      s += `<line x1="${p}" x2="${p + W}" y1="${y(t)}" y2="${y(t)}" stroke="${C.grid}"/>`;
      s += `<text x="${p - 5}" y="${y(t) + 4}" font-size="10.5" text-anchor="end" fill="${C.ink2}">${pct(t)}</text>`;
      s += `<text x="${x(t)}" y="${H + 26}" font-size="10.5" text-anchor="middle" fill="${C.ink2}">${pct(t)}</text>`;
    });
    s += `<line x1="${x(0)}" y1="${y(0)}" x2="${x(0.5)}" y2="${y(0.5)}" stroke="${C.ink2}" stroke-dasharray="4 4"/>`;
    noktalar.forEach(([t, g]) => s += `<circle cx="${x(t)}" cy="${y(g)}" r="4.5" fill="${C.s1}" stroke="#fff" stroke-width="2"><title>Tahmin ${pct(t)} → gözlenen ${pct(g)}</title></circle>`);
    s += `<text x="${p + W / 2}" y="${H + 42}" font-size="11" text-anchor="middle" fill="${C.ink2}">Tahmin edilen risk</text>`;
    return s + "</svg>";
  }

  // Mini eğilim çizgisi (pano satırları için)
  function kivilcim(degerler, esik) {
    const W = 90, H = 26, n = degerler.length;
    if (!n) return "";
    const max = Math.max(0.5, ...degerler.filter(v => v != null));
    const x = i => n === 1 ? W / 2 : 3 + (i * (W - 6)) / (n - 1), y = v => H - 3 - (v / max) * (H - 6);
    const d = degerler.map((v, i) => (i ? "L" : "M") + x(i) + " " + y(v)).join("");
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    if (esik != null) s += `<line x1="0" x2="${W}" y1="${y(esik)}" y2="${y(esik)}" stroke="${C.axis}" stroke-dasharray="3 3"/>`;
    s += `<path d="${d}" fill="none" stroke="${C.s1}" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<circle cx="${x(n - 1)}" cy="${y(degerler[n - 1])}" r="3" fill="${C.s1}"/>`;
    return s + "</svg>";
  }

  // Tablo görünümü (erişilebilirlik)
  function tablo(basliklar, satirlar) {
    return `<details class="tableview"><summary>Tablo olarak göster</summary><div class="table-wrap"><table><thead><tr>${basliklar.map(b => `<th>${esc(b)}</th>`).join("")}</tr></thead><tbody>${satirlar.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
  }

  window.Charts = { cizgi, yatayCubuk, adillik, kalibrasyon, kivilcim, tablo, esc, pct, C };
})();
