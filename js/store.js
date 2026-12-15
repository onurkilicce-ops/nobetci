/*
 * Durum deposu: rol, güvenli mod, denetim kaydı, itirazlar.
 * Tarayıcının localStorage'ı kullanılır; erişilemezse (gizli pencere vb.)
 * bellekte tutulur. Sunucu yoktur; her tarayıcının durumu kendine aittir.
 */
(function () {
  const ANAHTAR = "nobetci-durum-v1";
  const SIM = window.NOBETCI_DATA.uretim.simulasyon_saati;
  const P03 = window.NOBETCI_DATA.hastalar.find(h => h.id === "P03");

  const varsayilan = () => ({
    rol: null,
    esik: window.NobetciModel.VARSAYILAN_ESIK, // onaylı bildirim eşiği (Eşik yönetimi ekranı)
    esikTalebi: null,           // KD onayı bekleyen eşik değişikliği ve etki raporu
    esikGecmisi: [],            // bu tarayıcıda onaylanan eşik değişiklikleri
    acilErisim: {},             // hastaId -> acil erişim (break-glass) kaydı
    kaliteTakip: {},
    kesinti: null,              // demo: { kaynak, dk } — veri akışı kesintisi (sessiz hata)
    ekOlaylar: [],              // bu tarayıcıda açılan olaylar (ör. otomatik S1)
    guvenliMod: false,
    guvenliModNedeni: null,
    ydBildirimiGoruldu: {},     // rol -> true (YZ bildirimi modalı)
    yanitlar: {},               // hastaId -> son uyarı yanıtı
    // Bu vardiyada gönderilen bildirimler. Yanıt penceresi 30 dk'dır (iş sözlüğü: "Uyarı yanıtı").
    // Demo anlatısında Yatak 3'ün bildirimi simülasyon anında ("şimdi") gelir.
    bildirimler: { P03: { zaman: SIM, kime: "HMS-01" } },
    yanitsizDemo: false,        // demo: "30 dakika yanıt gelmezse" durumunu göster
    vardiyaBildirim: 1,         // bu vardiyada gönderilmiş bildirim sayısı (sentetik başlangıç)
    kayitlar: [
      { id: "LOG-1001", zaman: "2027-10-14T02:14", tur: "Bildirim gönderildi", hasta: "hst_3f9a21c07e", servis: "H1-DAH-03", rol: "Sistem", kisi: "Nöbetçi", detay: "Risk %41 ≥ eşik %30 (Yatak 7, önceki gece)" },
      { id: "LOG-1002", zaman: "2027-10-14T02:31", tur: "Uyarı yanıtı", hasta: "hst_3f9a21c07e", servis: "H1-DAH-03", rol: "Hemşire", kisi: "HMS-03", detay: "Değerlendirdim, aksiyon aldım: vital tekrarlandı, hekim bilgilendirildi" },
      { id: "LOG-1003", zaman: "2027-10-14T07:52", tur: "Veri kalitesi", hasta: "—", servis: "H1-DAH-03", rol: "Sistem", kisi: "Kalite kuralı", detay: "6 vital kaydı vardiya sonunda toplu girildi (gecikme > 4 sa)" },
      { id: "LOG-1004", zaman: "2027-10-14T08:05", tur: "Karantina", hasta: "hst_—", servis: "H1-DAH-03", rol: "Sistem", kisi: "Kalite kuralı", detay: "Potasyum sonucu birimsiz geldi; skora alınmadı" },
      { id: "LOG-1005", zaman: SIM, tur: "Bildirim gönderildi", hasta: P03 ? P03.takma_id : "—", servis: "H1-DAH-03", rol: "Sistem", kisi: "Nöbetçi", detay: "Risk eşiği aştı (Yatak 3) · sorumlu hemşireye mobil bildirim · yanıt penceresi 30 dk" },
    ],
    itirazlar: [
      { id: "GB-207", tur: "Veri hatalı", kaynak: "Hemşire", servis: "H1-DAH-03", hasta: "Yatak 16", aciklama: "Nabız 300 olarak girilmiş; monitörde 100. Giriş hatası.", kime: "Klinik veri gözetmeni", durum: "İncelemede", sla: "2 iş günü", zaman: "2027-10-14T06:40" },
      { id: "GB-198", tur: "Uyarı klinik olarak uygun değil", kaynak: "Hemşire", servis: "H1-DAH-04", hasta: "Yatak 22", aciklama: "Kronik KOAH hastası, bazal SpO₂ %89-90. Her gece uyarı veriyor.", kime: "Klinik veri gözetmeni → kurul", durum: "Çözüldü: kurula örüntü raporu sunuldu", sla: "2 iş günü", zaman: "2027-10-10T23:15" },
      { id: "KB-031", tur: "KVKK m.11 başvurusu", kaynak: "Hasta yakını", servis: "H1-DAH-03", hasta: "—", aciklama: "Babam hakkında sistemin ne dediğini öğrenmek istiyoruz.", kime: "KVKK irtibat kişisi", durum: "Açık · yasal süre 30 gün", sla: "30 gün", zaman: "2027-10-12T14:00" },
    ],
  });

  let durum;
  try {
    // Eski sürümden kalan kayıtlı durumda yeni alanlar yoksa varsayılanla tamamlanır.
    durum = Object.assign(varsayilan(), JSON.parse(localStorage.getItem(ANAHTAR)) || {});
  } catch (e) {
    durum = varsayilan();
  }
  window.NobetciModel.esikAyarla(durum.esik);

  function kaydet() {
    try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch (e) { /* bellekte devam */ }
  }

  let sayac = 2000;
  function logla(tur, detay, ek = {}) {
    const k = Object.assign({
      id: "LOG-" + (sayac++ + Math.floor(Math.random() * 90)),
      zaman: SIM, tur, detay, servis: "H1-DAH-03",
      rol: durum.rol ? ROLLER[durum.rol].ad : "—",
      kisi: durum.rol === "hemsire" ? "HMS-01" : durum.rol === "hekim" ? "HKM-04" : durum.rol === "kalite" ? "KAL-02" : "—",
      hasta: "—",
    }, ek);
    durum.kayitlar.unshift(k);
    kaydet();
    return k;
  }

  const ROLLER = {
    hemsire: { ad: "Hemşire", kim: "Hemşire D. Arı · H1-DAH-03 · gündüz vardiyası", rotalar: ["pano", "hasta", "bildirim", "itiraz", "veri-sozlugu", "model-karti", "hasta-bilgi"] },
    hekim: { ad: "Hekim", kim: "Dr. B. Uslu · Dahiliye nöbetçi hekimi", rotalar: ["pano", "hasta", "itiraz", "veri-sozlugu", "model-karti", "hasta-bilgi"] },
    kalite: { ad: "Kalite yöneticisi", kim: "Klinik kalite ve Yapay Zeka Kurulu üyesi", rotalar: ["izleme", "veri-kalitesi", "esik", "itiraz", "kayitlar", "veri-sozlugu", "model-karti", "hasta-bilgi"] },
    hasta: { ad: "Hasta / yakını", kim: "Bilgilendirme ekranı (giriş gerektirmez)", rotalar: ["hasta-bilgi"] },
  };

  window.Store = {
    get: () => durum,
    set(patch) {
      Object.assign(durum, patch);
      if ("esik" in patch) window.NobetciModel.esikAyarla(durum.esik);
      kaydet();
    },
    logla, kaydet, ROLLER,
    sifirla() { durum = varsayilan(); window.NobetciModel.esikAyarla(durum.esik); kaydet(); },
  };
})();
