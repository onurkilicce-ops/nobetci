/*
 * Nöbetçi — yönetişim kuralları için otomatik testler.
 *
 * Bu dosya mevcut koda dokunmaz; js/model.js ve data/sentetik_veri.js dosyalarını
 * olduğu gibi kullanır. Amaç, README'de ve Yönetişim Dosyası'nda yazılı kuralların
 * skor motorunda gerçekten uygulandığını kanıtlamaktır.
 *
 * Çalıştırma:
 *   - Tarayıcı: tests/index.html dosyasını açın.
 *   - Terminal: node tests/calistir.js
 */
(function (kok) {
  const testler = [];
  const test = (grup, ad, fn) => testler.push({ grup, ad, fn });

  // --- Küçük doğrulama yardımcıları ------------------------------------------
  function dogru(kosul, mesaj) {
    if (!kosul) throw new Error(mesaj || "Koşul sağlanmadı");
  }
  function esit(gercek, beklenen, mesaj) {
    if (gercek !== beklenen) {
      throw new Error(`${mesaj || "Değer farklı"}: beklenen ${JSON.stringify(beklenen)}, gelen ${JSON.stringify(gercek)}`);
    }
  }

  // --- Veri yardımcıları ------------------------------------------------------
  const D = () => kok.NOBETCI_DATA;
  const M = () => kok.NobetciModel;
  const SIMDI = () => D().uretim.simulasyon_saati;
  const tumHastalar = () => D().hastalar.concat(D().diger_servis_hastalar || []);
  function hasta(id) {
    const h = tumHastalar().find(x => x.id === id);
    if (!h) throw new Error(`Test verisinde ${id} bulunamadı`);
    return h;
  }
  // Asıl veriyi bozmamak için derin kopya üzerinde değişiklik yapılır.
  const kopya = x => JSON.parse(JSON.stringify(x));
  const skor = (h, simdi) => M().skorla(h, simdi || SIMDI());
  // "2027-10-14T09:10" biçiminde, verilen dakika kadar önceki zaman
  function dakikaOnce(zaman, dakika) {
    const t = new Date(new Date(zaman + ":00Z").getTime() - dakika * 60000);
    return t.toISOString().slice(0, 16);
  }
  // Tek bir vital kaydı olan, tamamen normal bir yetişkin hasta
  function normalHasta(ek) {
    const simdi = SIMDI();
    return Object.assign({
      id: "TEST", yas: 50, gebe: false, palyatif: false, labs: [],
      vitals: [{ olcum: dakikaOnce(simdi, 30), giris: dakikaOnce(simdi, 25), rr: 16, spo2: 97, o2: false, sbp: 125, hr: 75, ates: 37.0, avpu: "A" }],
    }, ek || {});
  }

  // ==========================================================================
  // 1. Kapsam kuralları
  // ==========================================================================
  test("Kapsam", "18 yaş altı hastaya skor üretilmez (Yatak 9)", () => {
    const s = skor(hasta("P09"));
    esit(s.durum, "kapsam-disi", "Durum");
    esit(s.kapsamNedeni, "18 yaş altı", "Kapsam nedeni");
    dogru(s.risk === undefined, "Kapsam dışı hastada risk değeri olmamalı");
  });

  test("Kapsam", "Gebe hastaya skor üretilmez (Yatak 5)", () => {
    const s = skor(hasta("P05"));
    esit(s.durum, "kapsam-disi", "Durum");
    esit(s.kapsamNedeni, "Gebe hasta", "Kapsam nedeni");
    dogru(s.risk === undefined, "Gebe hastada risk değeri olmamalı");
  });

  test("Kapsam", "Kapsam dışı hastada NEWS2 yine de hesaplanır", () => {
    const s = skor(hasta("P05"));
    dogru(s.news2 && typeof s.news2.toplam === "number", "NEWS2 modelden bağımsız olarak gösterilmeli");
  });

  test("Kapsam", "Tam 18 yaşındaki hasta kapsam içindedir (sınır değer)", () => {
    esit(skor(normalHasta({ yas: 18 })).durum, "skor", "18 yaş");
    esit(skor(normalHasta({ yas: 17 })).durum, "kapsam-disi", "17 yaş");
  });

  test("Kapsam", "Palyatif bakım hastasında bildirim üretilmez (Yatak 11)", () => {
    const s = skor(hasta("P11"));
    esit(s.durum, "palyatif", "Durum");
    dogru(s.risk === undefined && s.seviye === undefined, "Palyatif hastada risk ya da seviye olmamalı");
  });

  // ==========================================================================
  // 2. Veri tazeliği
  // ==========================================================================
  test("Veri tazeliği", "6 saatten eski vitalde skor yerine 'bayat' döner (Yatak 12)", () => {
    const s = skor(hasta("P12"));
    esit(s.durum, "bayat", "Durum");
    dogru(s.risk === undefined, "Bayat veride düşük bir risk gösterilmemeli");
    dogru(s.tazelikDk > 6 * 60, "Tazelik 6 saatten fazla olmalı");
  });

  test("Veri tazeliği", "Sınır: tam 6 saat skorlanır, 6 saat 1 dakika bayattır", () => {
    const simdi = SIMDI();
    const h = normalHasta();
    h.vitals[0].olcum = dakikaOnce(simdi, 360);
    esit(skor(h).durum, "skor", "360 dakika");
    h.vitals[0].olcum = dakikaOnce(simdi, 361);
    esit(skor(h).durum, "bayat", "361 dakika");
  });

  test("Veri tazeliği", "Henüz ölçümü olmayan hasta 'veri yok' döner", () => {
    esit(skor(normalHasta({ vitals: [] })).durum, "veri-yok", "Durum");
  });

  test("Veri tazeliği", "Simülasyon saatinden sonraki ölçümler kullanılmaz", () => {
    const h = normalHasta();
    const gelecek = { olcum: "2099-01-01T00:00", giris: "2099-01-01T00:00", rr: 30, spo2: 85, o2: true, sbp: 80, hr: 140, ates: 39.5, avpu: "U" };
    h.vitals.push(gelecek);
    const s = skor(h);
    dogru(s.sonVital !== gelecek, "Gelecekteki kayıt son vital olarak seçilmemeli");
    esit(s.seviye, "dusuk", "Seviye");
  });

  // ==========================================================================
  // 3. Eksik ve geçersiz veri
  // ==========================================================================
  test("Eksik ve geçersiz veri", "Girilmemiş solunum sayısı 'eksik' listelenir (Yatak 17)", () => {
    const s = skor(hasta("P17"));
    esit(s.durum, "skor", "Durum");
    dogru(s.eksikVital.some(e => e.alan === "rr" && e.neden === "girilmedi"), "Solunum sayısı 'girilmedi' olarak listelenmeli");
    dogru(!s.katkilar.some(k => k.anahtar === "rr"), "Eksik solunum sayısı nokta tahmine katkı vermemeli");
  });

  test("Eksik ve geçersiz veri", "Eksik vital normal sayılmaz: aralığın üst sınırı bildirim eşiğini geçer (Yatak 17)", () => {
    const s = skor(hasta("P17"));
    dogru(s.risk < M().ESIK_BILDIRIM, "Nokta tahmin eşiğin altında olmalı (senaryo gereği)");
    dogru(s.bant[1] >= M().ESIK_BILDIRIM, `Üst sınır (%${(s.bant[1] * 100).toFixed(0)}) eşiği geçmeli`);
  });

  test("Eksik ve geçersiz veri", "Aynı hastada solunum sayısı normal girilseydi aralık daha dar olurdu", () => {
    const eksik = skor(hasta("P17"));
    const h = kopya(hasta("P17"));
    h.vitals[h.vitals.length - 1].rr = 16;
    const tam = skor(h);
    dogru(eksik.bant[1] > tam.bant[1], "Eksik veride üst sınır, tam veridekinden yüksek olmalı");
    dogru(!tam.eksikVital.some(e => e.alan === "rr"), "Tam veride solunum sayısı eksik listelenmemeli");
  });

  test("Eksik ve geçersiz veri", "Eksik bilgi arttıkça belirsizlik düzeyi yükselir", () => {
    esit(skor(normalHasta()).belirsizlik, "yüksek", "Laboratuvarı olmayan hasta (kreatinin + lökosit eksik)");
    esit(skor(hasta("P03")).belirsizlik, "düşük", "Tüm verisi olan Yatak 3");
  });

  test("Eksik ve geçersiz veri", "Nabız 300 skora alınmaz ve kontrol uyarısı üretir (Yatak 16)", () => {
    const s = skor(hasta("P16"));
    dogru(!s.katkilar.some(k => k.anahtar === "hr"), "Geçersiz nabız katkı vermemeli");
    dogru(s.sorunlar.some(x => x.alan === "hr" && x.deger === 300), "Nabız 300 için veri sorunu kaydı olmalı");
    dogru(s.eksikVital.some(e => e.alan === "hr" && e.neden === "geçersiz değer"), "Nabız 'geçersiz değer' olarak listelenmeli");
  });

  test("Eksik ve geçersiz veri", "Geçersiz değer NEWS2'ye de girmez", () => {
    const s = skor(hasta("P16"));
    esit(s.news2.toplam, null, "Geçersiz nabızla NEWS2 toplamı");
    dogru(!("hr" in s.news2.parcalar), "Geçersiz nabza puan atanmamalı");
    dogru(s.news2.eksikler.includes("hr"), "NEWS2 nabzı eksik olarak işaretlemeli");
  });

  test("Eksik ve geçersiz veri", "Fizyolojik aralığın sınır değerleri geçerli sayılır", () => {
    const G = M().GECERLI;
    for (const [alan, [alt, ust]] of Object.entries(G)) {
      for (const deger of [alt, ust]) {
        const h = normalHasta();
        h.vitals[0][alan] = deger;
        dogru(!skor(h).sorunlar.some(x => x.alan === alan), `${alan} = ${deger} geçerli sayılmalı`);
      }
      const h = normalHasta();
      h.vitals[0][alan] = ust + 1;
      dogru(skor(h).sorunlar.some(x => x.alan === alan), `${alan} = ${ust + 1} geçersiz sayılmalı`);
    }
  });

  // ==========================================================================
  // 4. Laboratuvar verisi
  // ==========================================================================
  test("Laboratuvar", "Birimsiz potasyum karantinaya alınır ve raporlanır (Yatak 15)", () => {
    const s = skor(hasta("P15"));
    dogru(s.sorunlar.some(x => x.alan === "potasyum" && /karantina/.test(x.mesaj)), "Potasyum karantina uyarısı olmalı");
  });

  test("Laboratuvar", "Karantinadaki laktat skora girmez, eksik bilgi sayılır", () => {
    const h = normalHasta({
      labs: [{ test: "laktat", ad: "Laktat", olcum: dakikaOnce(SIMDI(), 60), deger: null, birim: null, ham_deger: 5.1, ham_birim: "", durum: "karantina", kaynak: "Test" }],
    });
    const s = skor(h);
    dogru(!s.katkilar.some(k => k.anahtar === "laktat"), "Karantinadaki laktat katkı vermemeli");
    dogru(s.eksik.includes("Laktat (karantinada)"), "Laktat 'karantinada' olarak eksik listesine yazılmalı");
  });

  test("Laboratuvar", "mg/dL ile gelen sonuç SI birimine çevrilir ve dönüşüm gösterilir (Yatak 7)", () => {
    const s = skor(hasta("P07"));
    const donusen = s.katkilar.filter(k => k.kaynak && k.kaynak.donusum);
    dogru(donusen.length > 0, "En az bir laboratuvar katkısında dönüşüm bilgisi olmalı");
    donusen.forEach(k => dogru(k.birim !== "mg/dL", `${k.etiket} skora SI biriminde girmeli`));
  });

  test("Laboratuvar", "24 saatten eski laboratuvar sonucu kullanılmaz", () => {
    const h = normalHasta({
      labs: [{ test: "kreatinin", ad: "Kreatinin", olcum: dakikaOnce(SIMDI(), 1441), deger: 300, birim: "µmol/L", durum: "kabul", kaynak: "Test" }],
    });
    const s = skor(h);
    dogru(!s.katkilar.some(k => k.anahtar === "kreatinin"), "Eski kreatinin katkı vermemeli");
    dogru(s.eksik.includes("Kreatinin"), "Kreatinin eksik listelenmeli");
  });

  test("Laboratuvar", "İstenmemiş laktat eksik veri sayılmaz (dolaylı değişken)", () => {
    dogru(!skor(normalHasta()).eksik.some(e => /Laktat/.test(e)), "Laktat istenmemişse eksik listesinde görünmemeli");
  });

  // ==========================================================================
  // 5. Skor ve açıklama
  // ==========================================================================
  test("Skor ve açıklama", "Kötüleşen hasta (Yatak 3) yüksek risk ve bildirim seviyesindedir", () => {
    const s = skor(hasta("P03"));
    esit(s.seviye, "yuksek", "Seviye");
    dogru(s.risk >= M().ESIK_BILDIRIM, "Risk bildirim eşiğinin üstünde olmalı");
  });

  test("Skor ve açıklama", "'Neden bu sonuç?' çubukları skorun kendisidir (toplam katkı = logit)", () => {
    for (const id of ["P03", "P07", "P17", "P22"]) {
      const s = skor(hasta(id));
      const logit = M().TABAN + s.katkilar.reduce((a, k) => a + k.katki, 0);
      const risk = 1 / (1 + Math.exp(-logit));
      dogru(Math.abs(risk - s.risk) < 1e-12, `${id}: katkıların toplamı riski birebir vermeli`);
    }
  });

  test("Skor ve açıklama", "Katkılar büyükten küçüğe sıralıdır (ilk üç neden doğru seçilir)", () => {
    const k = skor(hasta("P03")).katkilar.map(x => x.katki);
    for (let i = 1; i < k.length; i++) dogru(k[i - 1] >= k[i], "Katkı sırası bozuk");
  });

  test("Skor ve açıklama", "Yaşın katkısı ayrı bir satır olarak görünür (Yatak 2)", () => {
    const yas = skor(hasta("P02")).katkilar.find(k => k.anahtar === "yas");
    dogru(yas, "Yaş katkısı listede olmalı");
    dogru(yas.katki > 0, "80 yaş üstü hastada yaş katkısı pozitif olmalı");
  });

  test("Skor ve açıklama", "Risk her zaman belirsizlik aralığının içindedir", () => {
    tumHastalar().forEach(h => {
      const s = skor(h);
      if (s.durum !== "skor") return;
      dogru(s.bant[0] <= s.risk && s.risk <= s.bant[1], `${h.id}: risk aralığın dışında`);
    });
  });

  test("Skor ve açıklama", "Aynı girdi her zaman aynı sonucu verir", () => {
    const a = JSON.stringify(skor(hasta("P03")));
    const b = JSON.stringify(skor(hasta("P03")));
    esit(a, b, "İki hesaplama");
  });

  test("Skor ve açıklama", "Önceki ölçümde eksik tansiyon sahte bir 'tansiyon düşüşü' üretmez", () => {
    const simdi = SIMDI();
    const h = normalHasta();
    h.vitals = [
      { olcum: dakikaOnce(simdi, 400), giris: dakikaOnce(simdi, 395), rr: 16, spo2: 97, o2: false, sbp: null, hr: 75, ates: 37.0, avpu: "A" },
      { olcum: dakikaOnce(simdi, 30), giris: dakikaOnce(simdi, 25), rr: 16, spo2: 97, o2: false, sbp: 125, hr: 75, ates: 37.0, avpu: "A" },
    ];
    dogru(!skor(h).katkilar.some(k => k.anahtar === "sbp_trend"), "Eksik değerle eğilim hesaplanmamalı");
  });

  // ==========================================================================
  // 6. Eşik
  // ==========================================================================
  test("Eşik", "Varsayılan bildirim eşiği %30'dur", () => {
    esit(M().ESIK_BILDIRIM, 0.30, "Eşik");
  });

  test("Eşik", "Eşik düşürülünce orta riskli hasta (Yatak 7) bildirim seviyesine çıkar", () => {
    esit(skor(hasta("P07")).seviye, "orta", "%30 eşikte seviye");
    M().esikAyarla(0.15);
    esit(skor(hasta("P07")).seviye, "yuksek", "%15 eşikte seviye");
  });

  test("Eşik", "Geçersiz eşik değerleri yok sayılır", () => {
    [0, 1, 1.5, -0.2, "0.2", null].forEach(v => {
      M().esikAyarla(v);
      esit(M().ESIK_BILDIRIM, 0.30, `esikAyarla(${JSON.stringify(v)}) sonrası eşik`);
    });
  });

  // ==========================================================================
  // 7. NEWS2 (Royal College of Physicians, 2017)
  // ==========================================================================
  test("NEWS2", "Tüm değerleri normal hasta 0 puan, rutin izlem", () => {
    const n = M().news2({ rr: 16, spo2: 97, o2: false, sbp: 125, hr: 75, ates: 37.0, avpu: "A" });
    esit(n.toplam, 0, "Toplam");
    esit(n.klinikYanit, "rutin", "Klinik yanıt");
  });

  test("NEWS2", "Tek parametrede 3 puan acil değerlendirme gerektirir", () => {
    const n = M().news2({ rr: 26, spo2: 97, o2: false, sbp: 125, hr: 75, ates: 37.0, avpu: "A" });
    esit(n.toplam, 3, "Toplam");
    esit(n.klinikYanit, "acil-değerlendirme", "Klinik yanıt");
  });

  test("NEWS2", "Toplam 7 ve üzeri acil yanıt gerektirir", () => {
    const n = M().news2({ rr: 26, spo2: 91, o2: true, sbp: 98, hr: 118, ates: 38.6, avpu: "A" });
    esit(n.toplam, 13, "Toplam (Yatak 3'ün son ölçümü)");
    esit(n.klinikYanit, "acil", "Klinik yanıt");
  });

  test("NEWS2", "Bilinç bozukluğu (AVPU ≠ A) tek başına 3 puandır", () => {
    const n = M().news2({ rr: 16, spo2: 97, o2: false, sbp: 125, hr: 75, ates: 37.0, avpu: "V" });
    esit(n.parcalar.avpu, 3, "AVPU puanı");
  });

  test("NEWS2", "Yatak 17: solunum eksikken toplam ve klinik yanıt üretilmez", () => {
    const n = skor(hasta("P17")).news2;
    dogru(n.eksikParametre && n.eksikler.includes("rr"), "Solunum eksik olmalı");
    esit(n.toplam, null, "NEWS2 toplamı");
    esit(n.klinikYanit, null, "Klinik yanıt");
    dogru(!("rr" in n.parcalar), "Eksik solunuma puan atanmamalı");
  });

  for (const alan of ["rr", "spo2", "o2", "sbp", "hr", "ates", "avpu"]) {
    test("NEWS2", alan + " alanı yokken diğer ölçümlerden puan üretilmez", () => {
      const h = normalHasta();
      delete h.vitals[0][alan];
      const n = skor(h).news2;
      dogru(n.eksikParametre && n.eksikler.includes(alan), "Eksik alan işaretlenmeli");
      esit(n.toplam, null, "NEWS2 toplamı");
      esit(n.klinikYanit, null, "Klinik yanıt");
      esit(Object.keys(n.parcalar).length, 0, "Puanlanan bileşen sayısı");
    });
  }

  test("NEWS2", "Geçersiz sayısal ve kategorik değerler birlikte bildirilir", () => {
    const v = normalHasta().vitals[0];
    const n = M().news2({ ...v, hr: NaN, o2: "", avpu: "?" });
    esit(n.toplam, null, "NEWS2 toplamı");
    for (const alan of ["hr", "o2", "avpu"]) dogru(n.eksikler.includes(alan), alan);
  });

  test("NEWS2", "Yatak 17: eksik ölçüm geçmişte sayısal puan olarak gösterilmez", () => {
    const h = hasta("P17");
    const kayit = M().gecmis(h, SIMDI()).find(g => g.zaman === skor(h).sonVital.olcum);
    esit(kayit.news2, null, "Geçmiş NEWS2");
  });

  test("NEWS2", "Eksik parametre işaretlenir", () => {
    const n = M().news2({ rr: null, spo2: 97, o2: false, sbp: 125, hr: 75, ates: 37.0, avpu: "A" });
    dogru(n.eksikParametre, "Eksik parametre bayrağı açık olmalı");
    dogru(n.eksikler.includes("rr"), "Solunum sayısı eksikler listesinde olmalı");
  });

  // ==========================================================================
  // 8. Sentetik veri (README'deki iddialar)
  // ==========================================================================
  test("Sentetik veri", "Hasta kimlikleri benzersizdir", () => {
    const ids = tumHastalar().map(h => h.id);
    esit(new Set(ids).size, ids.length, "Benzersiz kimlik sayısı");
  });

  test("Sentetik veri", "Aynı serviste iki hasta aynı adı taşımaz", () => {
    const adlar = D().hastalar.map(h => `${h.ad} ${h.soyad}`);
    esit(new Set(adlar).size, adlar.length, "Benzersiz ad sayısı");
  });

  test("Sentetik veri", "Servisteki cinsiyet dağılımı dengelidir (9 kadın, 8 erkek)", () => {
    const say = c => D().hastalar.filter(h => h.cinsiyet === c).length;
    const cinsiyetler = [...new Set(D().hastalar.map(h => h.cinsiyet))];
    const sayilar = cinsiyetler.map(say).sort((a, b) => b - a);
    esit(sayilar.join("/"), "9/8", "Dağılım");
  });

  test("Sentetik veri", "Veri sentetik olarak işaretlenmiştir", () => {
    dogru(/sentetik/i.test(D().uretim.uyari), "Üretim bilgisinde sentetik veri uyarısı olmalı");
  });

  // ==========================================================================
  // Çalıştırıcı
  // ==========================================================================
  function calistir() {
    const sonuclar = testler.map(t => {
      try {
        t.fn();
        return { grup: t.grup, ad: t.ad, gecti: true };
      } catch (e) {
        return { grup: t.grup, ad: t.ad, gecti: false, hata: e.message };
      } finally {
        // Bir test eşiği değiştirdiyse sonraki testleri etkilemesin
        M().esikAyarla(M().VARSAYILAN_ESIK);
      }
    });
    const gecen = sonuclar.filter(s => s.gecti).length;
    return { sonuclar, gecen, kalan: sonuclar.length - gecen, toplam: sonuclar.length };
  }

  kok.NobetciTestleri = { calistir };
})(typeof window !== "undefined" ? window : globalThis);
