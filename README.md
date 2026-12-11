# Nöbetçi — Klinik Kötüleşme Erken Uyarı Sistemi (prototip)

**Ders:** Yapay Zeka için Veri Yönetişimi ve Etik Çerçeveler · Acıbadem Mehmet Ali Aydınlar Üniversitesi · 2026-27 Güz
**Vaka:** A — Yıldız Sağlık Grubu · **İz:** A — Ürün Deneyimi ve Prototip
**Grup:** … · **Üyeler:** …

Nöbetçi, servis hastalarında önümüzdeki 12 saatte kötüleşme riskini tahmin eden bir karar destek ürününün tıklanabilir prototipidir. Amacı modelin doğruluğunu değil, Yönetişim Dosyası'ndaki kararların kullanıcının ekranında nasıl göründüğünü göstermektir: şeffaflık, insan kontrolü, itiraz hakkı, veri tazeliği ve izleme.

> Tüm veriler sentetiktir. Skor eğitilmiş bir model değil, `js/model.js` içinde açıkça yazılmış kurallardır. Klinik kullanım için değildir.

**Canlı prototip:** `https://<kullanici-adi>.github.io/<depo-adi>/` (yayımladıktan sonra güncelleyin)

## Çalıştırma

Derleme adımı ve bağımlılık yoktur.

**En kolay yol:** `index.html` dosyasını tarayıcıda çift tıklayarak açın. Veri bir `.js` dosyası olarak yüklendiği için `file://` ile de çalışır.

**Yerel sunucu ile (önerilen):**

```bash
cd nobetci
python3 -m http.server 8000
# tarayıcıda http://localhost:8000 adresini açın
```

**GitHub Pages ile yayımlama:**

1. Depoyu GitHub'a gönderin.
2. *Settings → Pages → Build and deployment* bölümünde *Source: Deploy from a branch*, *Branch: main*, klasör `/ (root)` seçin.
3. Bir iki dakika sonra prototip `https://<kullanici-adi>.github.io/<depo-adi>/` adresinde yayında olur.

Sunum öncesi demo durumunu temizlemek için giriş ekranındaki **Demo verisini sıfırla** düğmesini kullanın. Durum yalnızca tarayıcınızın `localStorage` alanında tutulur; sunucu yoktur.

## Ekranlar

| # | Ekran | Rota | Kim görür? |
|---|---|---|---|
| 0 | Giriş, rol seçimi, YZ bildirimi | `#/` | herkes |
| 1 | Servis panosu (hemşire istasyonu) | `#/pano` | hemşire, hekim |
| 2 | Hasta detayı: "Neden bu sonuç?", veri kaynağı ve tazelik | `#/hasta/P03` | hemşire, hekim |
| 3 | Mobil bildirim ve yanıt (telefon görünümü) | `#/bildirim/P03` | hemşire |
| 4 | Geri bildirim ve itiraz akışı | `#/itiraz` | hemşire, hekim, kalite |
| 5 | Yönetici izleme paneli ve güvenli mod | `#/izleme` | kalite yöneticisi |
| 6 | Hasta ve yakını bilgilendirme, KVKK başvurusu | `#/hasta-bilgi` | herkes |
| 7 | Model kartı, veri kaynakları, eşik geçmişi | `#/model-karti` | hemşire, hekim, kalite |
| 8 | Denetim kaydı | `#/kayitlar` | kalite yöneticisi |

Rolün göremediği bir ekrana gidilirse "erişiminiz yok" sayfası çıkar; bu, Yönetişim Dosyası Bölüm 6'daki erişim kurallarının (ABAC) gösterimidir.

Ekranların yönetişim kararlarıyla eşleşmesi: [`docs/yonetisim-ekran-eslemesi.md`](docs/yonetisim-ekran-eslemesi.md)
Ana senaryodaki kullanıcı yolculuğu: [`docs/ekran-akisi.md`](docs/ekran-akisi.md)

## Sunum için demo akışı (yaklaşık 4 dakika)

1. **Hemşire** rolüyle girin ve YZ bildirimini okuyun. Servis panosunda Yatak 3 en üsttedir.
2. Yatak 3'ü açın. "Neden bu sonuç?" paneli, veri tazeliği tablosu ve 24 saatlik eğilim görünür.
3. **Mobil bildirim görünümü**ne geçin. Kilit ekranında yalnızca baş harfler var. Yanıtı gerekçesiz kaydetmeyi deneyin: sistem izin vermez.
4. Panoya dönün: Yatak 12 (bayat veri, skor yok), Yatak 5 ve 9 (kapsam dışı), Yatak 16 (nabız 300, skora alınmadı), Yatak 15 (birimsiz potasyum, karantinada).
5. **Kalite yöneticisi** rolüyle girin. İzleme panelinde adillik ihlali (18–44 yaş), laktat kayması ve alarm yükü ihlali görünür. **Güvenli moda geç** düğmesiyle modeli kapatın, sonra hemşire rolünde panonun NEWS2'ye göre sıralandığını gösterin.
6. **Hasta / yakını** ekranında aydınlatma metnini ve başvuru formunu gösterin.

## Dosya yapısı

```
index.html                      Uygulama kabuğu
css/app.css                     Stil
js/model.js                     Kural tabanlı skor motoru ve NEWS2 hesabı
js/charts.js                    Bağımlılıksız SVG grafikler (her grafiğin tablo görünümü var)
js/store.js                     Rol, güvenli mod, denetim kaydı ve itirazlar (localStorage)
js/app.js                       Ekranlar ve yönlendirme
data/sentetik_veri.js           Tarayıcının okuduğu sentetik veri (üretilmiş dosya)
data/sentetik_veri.json         Aynı verinin okunabilir kopyası
scripts/sentetik_veri_uret.py   Sentetik veri üretici
docs/                           İz A teslim belgeleri
```

## "Model" nasıl çalışıyor?

Yönetişim Dosyası'nda seçilen model türü, açıklaması kesin olan toplamsal bir modeldir (Explainable Boosting Machine). Prototip bu yapıyı sabit kurallarla taklit eder:

```
logit = −4,2 + Σ katkı(bulgu)        risk = 1 / (1 + e^(−logit))
```

Her bulgu için parça parça bir puan tablosu vardır (ör. solunum sayısı 21–24 ise +0,6; 25 ve üstü ise +1,3). "Neden bu sonuç?" panelindeki çubuklar bu katkıların kendisidir; yaklaşık bir açıklama değildir. Katsayılar örnek amaçlıdır, klinik geçerlilik iddiası yoktur.

Yönetişim kuralları skordan önce uygulanır:

- 18 yaş altı ve gebe hastalarda skor üretilmez (kapsam dışı).
- Palyatif bakım kararı olan hastalarda bildirim kapalıdır.
- Son vital 6 saatten eskiyse skor yerine "ölçüm gerekiyor" gösterilir.
- Fizyolojik aralık dışındaki değerler (ör. nabız 300) skora alınmaz ve kontrol uyarısı çıkar.
- Birimi tanımsız laboratuvar sonucu karantinaya alınır; mg/dL gibi bilinen birimler SI birimine çevrilir.
- Belirsizlik bandı eksik bilgi arttıkça genişler (prototipte basit bir kural).

NEWS2, Royal College of Physicians (2017) puanlamasıyla, modelden bağımsız olarak hesaplanır ve her ekranda modelin yanında gösterilir.

## Sentetik veri nasıl üretildi?

Hiçbir gerçek kişi verisi kullanılmadı. Veri, `scripts/sentetik_veri_uret.py` betiğiyle sabit bir tohumla (2027) üretilir; her çalıştırmada aynı çıktı oluşur:

```bash
python3 scripts/sentetik_veri_uret.py
```

- **Senaryo hastaları (11 kişi):** Her biri Yönetişim Dosyası'ndaki bir kararı göstermek için elle tanımlandı: kötüleşen hasta, bayat veri, gebe ve 18 yaş altı hasta, palyatif bakım, eksik laboratuvar, birimi tanımsız sonuç, imkânsız nabız değeri, ileri yaş.
- **Dolgu hastalar (5 kişi):** Stabil vital bulgularla rastgele üretildi. Yaş dört gruptan (18–44, 45–64, 65–79, 80+) seçilir.
- **Gece toplu giriş:** Bazı gece ölçümlerinin giriş zamanı vardiya sonuna (07:50) ayarlandı; vakadaki "gece girişleri gecikmeli" sorununu gösterir.
- **İsimler:** Yaygın Türkçe ad ve soyadlarından rastgele birleştirildi. Aynı serviste iki hastanın aynı adı taşımaması sağlandı.
- **İzleme paneli verileri:** Haftalık PPV, duyarlılık, kayma (PSI) ve alt grup duyarlılığı değerleri, panelin eşik ihlallerini nasıl gösterdiğini sergilemek için elle seçilmiş sentetik değerlerdir.

**Temsil kontrolü:** Betik sonunda yaş aralığı ve cinsiyet dağılımı yazdırılır. İlk sürümde cinsiyet rastgele seçiliyordu ve 16 hastanın 11'i erkek çıktı. Senaryo hastaları erkek ağırlıklı olduğu için dolgu hastaların cinsiyeti dengelendi (son dağılım: 9 kadın, 7 erkek). Sentetik veride de temsil sorunu olabileceğini bu yüzden açıkça kontrol ediyoruz.

## Bilinen sınırlamalar

- Yönetişim Dosyası 8 laboratuvar testi öngörür; prototip sadeleştirme için yalnızca laktat, kreatinin ve lökositi skora katar (potasyum ve CRP ekranda bilgi olarak görünür).
- Gerçek kimlik doğrulama yoktur; rol seçimi yalnızca gösterim içindir.
- Simülasyon saati 14.10.2027 09:10'a sabitlenmiştir; süreler bu ana göre hesaplanır.
- Durum yalnızca kullanılan tarayıcıda tutulur; iki kişi aynı veriyi paylaşmaz.
- Masaüstü ekranlar için tasarlandı; mobil bildirim ekranı telefon çerçevesi içinde gösterilir.

## Katkı

Her grup üyesinin depoya en az bir anlamlı katkısı (commit) olmalıdır. Kod dışı katkılar (belgeler, kullanıcı testi notu, tasarım gerekçesi) de `docs/` altında commit edilir.

## Lisans

MIT. Ayrıntılar için `LICENSE` dosyasına bakın.
