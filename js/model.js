/*
 * Nöbetçi — prototip skor motoru.
 *
 * ÖNEMLİ: Bu gerçek, eğitilmiş bir model DEĞİLDİR. Ders yönergesine uygun olarak
 * "model" sabit kurallarla çalışır. Yönetişim Dosyası'ndaki model türünü
 * (Explainable Boosting Machine) taklit etmek için her özellik için basit bir
 * "şekil fonksiyonu" (parça parça puan) tanımlanmıştır:
 *
 *     logit = TABAN + Σ katkı(özellik)
 *     risk  = 1 / (1 + e^(-logit))
 *
 * Katkılar toplamsal olduğu için "Neden bu sonuç?" paneli yaklaşık değil,
 * KESİN katkıları gösterir. Katsayılar klinik sezgiyle seçilmiş örnek
 * değerlerdir; hiçbir klinik geçerlilik iddiası yoktur.
 */
(function () {
  const TABAN = -4.2;            // tüm katkılar 0 iken risk ≈ %1,5
  // Bölüm 1: alarm bütçesine göre seçilen eşik. Değiştirilebilir, ama yalnızca etki
  // raporu ve Klinik Direktör onayıyla (RACI faaliyet 1; app.js "Eşik yönetimi").
  let esikBildirim = 0.30;
  // "İzle" bandının alt sınırı; eşik çok düşürülürse bandın boşalmaması için eşiğin yarısına iner.
  const esikIzle = () => Math.min(0.15, esikBildirim / 2);
  const BAYAT_SAAT = 6;          // Bölüm 3: 6 saatten eski vital -> skor yok
  const MODEL_SURUM = "v1.0 (prototip, kural tabanlı)";

  // Fizyolojik geçerlilik aralıkları (Bölüm 4, veri sözleşmesi alan 5)
  const GECERLI = {
    rr: [4, 60], spo2: [50, 100], sbp: [40, 300], hr: [20, 250], ates: [30, 45],
  };
  // Her ölçümde girilmesi beklenen vitaller (Bölüm 3, metrik 5: "beş temel vital" + bilinç ve oksijen desteği)
  const TEMEL_VITALLER = ["rr", "spo2", "sbp", "hr", "ates", "avpu", "o2"];

  const ETIKET = {
    rr: "Solunum sayısı", spo2: "SpO₂", o2: "Oksijen desteği", sbp: "Sistolik kan basıncı",
    hr: "Nabız", ates: "Ateş", avpu: "Bilinç (AVPU)", laktat: "Laktat", kreatinin: "Kreatinin",
    lokosit: "Lökosit", yas: "Yaş", rr_trend: "Solunum sayısı eğilimi (6 sa)", sbp_trend: "Tansiyon eğilimi (6 sa)",
  };

  // --- Şekil fonksiyonları: değer -> logit katkısı --------------------------
  const sekil = {
    rr: v => v <= 8 ? 0.9 : v <= 20 ? 0 : v <= 24 ? 0.6 : 1.3,
    spo2: v => v >= 96 ? 0 : v >= 94 ? 0.3 : v >= 92 ? 0.7 : 1.2,
    o2: v => v ? 0.5 : 0,
    sbp: v => v <= 90 ? 1.3 : v <= 100 ? 0.7 : v <= 110 ? 0.3 : v < 220 ? 0 : 0.8,
    hr: v => v <= 40 ? 1.0 : v <= 50 ? 0.3 : v <= 90 ? 0 : v <= 110 ? 0.3 : v <= 130 ? 0.7 : 1.1,
    ates: v => v <= 35 ? 0.7 : v <= 36 ? 0.2 : v <= 38 ? 0 : v <= 39 ? 0.2 : 0.4,
    avpu: v => v === "A" ? 0 : 1.4,
    laktat: v => v < 2 ? 0 : v <= 4 ? 0.6 : 1.2,
    kreatinin: v => v < 110 ? 0 : v <= 170 ? 0.2 : 0.5,
    lokosit: v => (v >= 4 && v <= 12) ? 0 : 0.3,
    yas: v => v < 65 ? 0 : v < 80 ? 0.3 : 0.6,
    rr_trend: d => d >= 6 ? 0.5 : 0,
    sbp_trend: d => d <= -20 ? 0.4 : 0,
  };

  // --- NEWS2 (Royal College of Physicians, 2017; SpO₂ ölçeği 1) ----------------
  function news2(v) {
    return v ? news2Hesapla(dogrula(v).temiz) : null;
  }

  function news2Hesapla(v) {
    // Eksik ölçümde kısmi toplam, normal bir sonuç gibi yorumlanabilir.
    const eksik = TEMEL_VITALLER.filter(k => v[k] == null);
    if (eksik.length) {
      return { toplam: null, parcalar: {}, eksikParametre: true, eksikler: eksik, klinikYanit: null };
    }
    const p = {
      rr: v.rr <= 8 ? 3 : v.rr <= 11 ? 1 : v.rr <= 20 ? 0 : v.rr <= 24 ? 2 : 3,
      spo2: v.spo2 <= 91 ? 3 : v.spo2 <= 93 ? 2 : v.spo2 <= 95 ? 1 : 0,
      o2: v.o2 ? 2 : 0,
      sbp: v.sbp <= 90 ? 3 : v.sbp <= 100 ? 2 : v.sbp <= 110 ? 1 : v.sbp <= 219 ? 0 : 3,
      hr: v.hr <= 40 ? 3 : v.hr <= 50 ? 1 : v.hr <= 90 ? 0 : v.hr <= 110 ? 1 : v.hr <= 130 ? 2 : 3,
      avpu: v.avpu === "A" ? 0 : 3,
      ates: v.ates <= 35 ? 3 : v.ates <= 36 ? 1 : v.ates <= 38 ? 0 : v.ates <= 39 ? 1 : 2,
    };
    const toplam = Object.values(p).reduce((a, b) => a + b, 0);
    const tekli3 = Object.values(p).some(x => x === 3);
    return { toplam, parcalar: p, eksikParametre: false, eksikler: eksik, klinikYanit: toplam >= 7 ? "acil" : (toplam >= 5 || tekli3) ? "acil-değerlendirme" : toplam >= 1 ? "düşük" : "rutin" };
  }

  const dk = (a, b) => (new Date(b) - new Date(a)) / 60000;
  const sig = x => 1 / (1 + Math.exp(-x));

  // Ham vital kaydını doğrula: geçersiz parametreleri ayıkla (skora girmez)
  function dogrula(v) {
    const sorunlar = [];
    const temiz = Object.assign({}, v);
    for (const [k, [lo, hi]] of Object.entries(GECERLI)) {
      if (v[k] == null) continue;
      if (!Number.isFinite(v[k]) || v[k] < lo || v[k] > hi) {
        sorunlar.push({ alan: k, deger: v[k], mesaj: `${ETIKET[k]} ${v[k]} fizyolojik aralık dışında (${lo}–${hi}); skora alınmadı, kontrol edin.` });
        temiz[k] = null;
      }
    }
    for (const [k, uygun] of [["o2", typeof v.o2 === "boolean"], ["avpu", ["A", "V", "P", "U"].includes(v.avpu)]]) {
      if (v[k] != null && !uygun) {
        sorunlar.push({ alan: k, deger: v[k], mesaj: ETIKET[k] + " geçersiz, kaynağı kontrol edin." });
        temiz[k] = null;
      }
    }
    return { temiz, sorunlar };
  }

  /*
   * Bir hasta için belirli bir "şimdi" anında skor hesaplar.
   * Döndürür: durum (skor | bayat | kapsam-disi | palyatif | veri-yok), risk, bant,
   *           katkılar, NEWS2, tazelik, veri sorunları.
   */
  function skorla(hasta, simdi, kaynakVeri) {
    const vitals = hasta.vitals.filter(v => v.olcum <= simdi).sort((a, b) => a.olcum.localeCompare(b.olcum));
    const son = vitals[vitals.length - 1];
    const sonuc = { modelSurum: MODEL_SURUM, katkilar: [], sorunlar: [], eksik: [], eksikVital: [] };

    if (!son) return Object.assign(sonuc, { durum: "veri-yok" });

    const { temiz, sorunlar } = dogrula(son);
    sonuc.sorunlar = sorunlar;
    sonuc.sonVital = son;
    sonuc.tazelikDk = dk(son.olcum, simdi);
    sonuc.girisGecikmesiDk = dk(son.olcum, son.giris);
    // NEWS2 geçersiz değerle hesaplanmaz: sorunlu parametre "eksik" sayılır
    sonuc.news2 = news2Hesapla(temiz);

    // Kapsam kuralları (model kartı: kullanım dışı alanlar)
    if (hasta.yas < 18 || hasta.gebe) {
      return Object.assign(sonuc, { durum: "kapsam-disi", kapsamNedeni: hasta.yas < 18 ? "18 yaş altı" : "Gebe hasta" });
    }
    if (hasta.palyatif) return Object.assign(sonuc, { durum: "palyatif" });
    if (sonuc.tazelikDk > BAYAT_SAAT * 60) return Object.assign(sonuc, { durum: "bayat" });

    // Özellik katkıları
    const ekle = (anahtar, deger, birim, katki, kaynak) => {
      sonuc.katkilar.push({ anahtar, etiket: ETIKET[anahtar], deger, birim, katki, kaynak });
    };
    const vitalKaynak = { sistem: "Hemşire bilgi sistemi", olcum: son.olcum, giris: son.giris };
    // Bölüm 3: "Eksik vital, normal vital değildir." Girilmemiş ya da geçersiz bir
    // vital sessizce atlanmaz: nokta tahmine girmez ama eksik listesine yazılır, olası
    // en kötü katkısı belirsizlik aralığına eklenir ve ekranda "girilmedi" olarak görünür.
    for (const k of TEMEL_VITALLER) {
      if (temiz[k] != null) continue;
      const neden = son[k] == null ? "girilmedi" : "geçersiz değer";
      sonuc.eksikVital.push({ alan: k, neden });
      sonuc.eksik.push(`${ETIKET[k]} (${neden})`);
    }
    if (temiz.rr != null) ekle("rr", temiz.rr, "/dk", sekil.rr(temiz.rr), vitalKaynak);
    if (temiz.spo2 != null) ekle("spo2", temiz.spo2, "%", sekil.spo2(temiz.spo2), vitalKaynak);
    if (temiz.o2 != null) ekle("o2", temiz.o2 ? "Var" : "Yok", "", sekil.o2(temiz.o2), vitalKaynak);
    if (temiz.sbp != null) ekle("sbp", temiz.sbp, "mmHg", sekil.sbp(temiz.sbp), vitalKaynak);
    if (temiz.hr != null) ekle("hr", temiz.hr, "/dk", sekil.hr(temiz.hr), vitalKaynak);
    if (temiz.ates != null) ekle("ates", temiz.ates, "°C", sekil.ates(temiz.ates), vitalKaynak);
    if (temiz.avpu != null) ekle("avpu", temiz.avpu, "", sekil.avpu(temiz.avpu), vitalKaynak);
    ekle("yas", hasta.yas, "yaş", sekil.yas(hasta.yas), { sistem: "HBYS (demografi)" });

    // 6 saatlik eğilimler: yalnızca iki ölçümde de geçerli değer varsa hesaplanır.
    // (Önceki sürümde eksik değer null - sayı = negatif sayı olarak hesaplanıyor ve
    // hastada olmayan bir "tansiyon düşüşü" riske katkı ekliyordu.)
    const onceki = vitals.filter(v => dk(v.olcum, son.olcum) >= 300 && dk(v.olcum, son.olcum) <= 540).pop();
    if (onceki) {
      const o = dogrula(onceki).temiz;
      const trend = (alan, anahtar, birim) => {
        if (temiz[alan] == null || o[alan] == null) return;
        const d = temiz[alan] - o[alan];
        ekle(anahtar, (d >= 0 ? "+" : "") + d, birim, sekil[anahtar](d), { sistem: "Türetilmiş (iki vital kaydı)", olcum: onceki.olcum });
      };
      trend("rr", "rr_trend", "/dk");
      trend("sbp", "sbp_trend", "mmHg");
    }

    // Laboratuvar: son 24 saat, yalnızca kabul edilen / dönüştürülen sonuçlar
    for (const test of ["laktat", "kreatinin", "lokosit"]) {
      const l = hasta.labs.filter(x => x.test === test && x.olcum <= simdi && dk(x.olcum, simdi) <= 1440).pop();
      // Laktat rutin istenmez; istenmemiş olması eksik veri sayılmaz (ve "istendi mi?"
      // bilgisi modele girmez — Bölüm 7, dolaylı değişkenler).
      if (!l) { if (test !== "laktat") sonuc.eksik.push(ETIKET[test]); continue; }
      if (l.durum === "karantina") { sonuc.eksik.push(ETIKET[test] + " (karantinada)"); continue; }
      ekle(test, l.deger, l.birim, sekil[test](l.deger), { sistem: "Laboratuvar (" + l.kaynak + ")", olcum: l.olcum, donusum: l.durum === "dönüştürüldü" ? `${l.ham_deger} ${l.ham_birim} → ${l.deger} ${l.birim}` : null });
    }
    // Karantinadaki diğer sonuçlar da raporlanır
    hasta.labs.filter(l => l.durum === "karantina").forEach(l => {
      sonuc.sorunlar.push({ alan: l.test, deger: l.ham_deger, mesaj: `${l.ad} sonucu (${l.ham_deger}) birimsiz geldi; karantinaya alındı, skora girmedi. Laboratuvar veri gözetmenine iletildi.` });
    });

    const logit = TABAN + sonuc.katkilar.reduce((a, k) => a + k.katki, 0);
    // Belirsizlik: prototipte basit kural — eksik bilgi arttıkça bant genişler.
    const yari = 0.25 + 0.2 * sonuc.eksik.length;
    sonuc.risk = sig(logit);
    // Eksik ya da geçersiz vitalin olası en kötü katkısı üst sınıra eklenir: nokta tahmin
    // yalnızca ölçülen değerlerden gelir, ama aralık "eksik = normal" varsayımını yapmaz.
    const enKotu = sonuc.eksikVital.filter(e => OLASI_ARALIKLAR[e.alan])
      .reduce((a, e) => a + Math.max(...OLASI_ARALIKLAR[e.alan].map(([, d]) => sekil[e.alan](d))), 0);
    sonuc.bant = [sig(logit - yari), Math.max(sig(logit + yari), sig(logit + enKotu))];
    sonuc.belirsizlik = sonuc.eksik.length >= 2 ? "yüksek" : sonuc.eksik.length === 1 ? "orta" : "düşük";
    sonuc.seviye = sonuc.risk >= esikBildirim ? "yuksek" : sonuc.risk >= esikIzle() ? "orta" : "dusuk";
    sonuc.katkilar.sort((a, b) => b.katki - a.katki);
    sonuc.durum = "skor";
    return sonuc;
  }

  /*
   * Eksik bir vitalin olası etkisi. Model toplamsal olduğu için eksik değerin her
   * olası aralıkta skoru ne kadar değiştireceği kesin hesaplanabilir. Amaç tahmin
   * yürütmek değil, "eksik = normal" varsayımının ne kadar yanıltıcı olabileceğini
   * göstermek ve ölçümü tamamlatmaktır.
   */
  const OLASI_ARALIKLAR = {
    o2: [["Yok", false], ["Var", true]],
    rr: [["12–20 /dk", 16], ["21–24 /dk", 22], ["≥ 25 /dk", 26]],
    spo2: [["≥ %96", 97], ["%92–95", 93], ["≤ %91", 90]],
    sbp: [["≥ 111 mmHg", 125], ["91–110 mmHg", 100], ["≤ 90 mmHg", 85]],
    hr: [["51–90 /dk", 75], ["91–130 /dk", 115], ["> 130 /dk", 135]],
    ates: [["36,1–38,0 °C", 37], ["38,1–39,0 °C", 38.5], ["≤ 35,0 °C", 35]],
    avpu: [["A (uyanık)", "A"], ["V / P / U", "V"]],
  };
  function eksikEtkisi(sonuc) {
    if (!sonuc || sonuc.durum !== "skor") return [];
    const logit = TABAN + sonuc.katkilar.reduce((a, k) => a + k.katki, 0);
    return sonuc.eksikVital.filter(e => OLASI_ARALIKLAR[e.alan]).map(e => ({
      alan: e.alan, etiket: ETIKET[e.alan], neden: e.neden,
      senaryolar: OLASI_ARALIKLAR[e.alan].map(([aralik, deger]) => ({ aralik, risk: sig(logit + sekil[e.alan](deger)) })),
    }));
  }

  // 24 saatlik skor geçmişi (her vital kaydı anında)
  function gecmis(hasta, simdi) {
    return hasta.vitals.filter(v => v.olcum <= simdi).map(v => {
      const s = skorla(hasta, v.olcum);
      return { zaman: v.olcum, risk: s.risk ?? null, news2: s.news2 ? s.news2.toplam : null };
    });
  }

  function esikAyarla(v) {
    if (typeof v === "number" && v > 0 && v < 1) esikBildirim = v;
  }

  window.NobetciModel = {
    skorla, gecmis, news2, eksikEtkisi, esikAyarla, ETIKET, TEMEL_VITALLER, GECERLI, BAYAT_SAAT, MODEL_SURUM, TABAN, sekil,
    VARSAYILAN_ESIK: 0.30,
    get ESIK_BILDIRIM() { return esikBildirim; },
    get ESIK_IZLE() { return esikIzle(); },
  };
})();
