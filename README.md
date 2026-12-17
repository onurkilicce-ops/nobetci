# Nöbetçi — Klinik Kötüleşme Erken Uyarı Sistemi (prototip)

**Dönem projesi** · Acıbadem Mehmet Ali Aydınlar Üniversitesi · 2026-27 Güz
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
| 0 | Giriş, rol seçimi, sistem bildirimi | `#/` | herkes |
| 1 | Servis panosu (hemşire istasyonu) | `#/pano` | hemşire, hekim |
| 2 | Hasta detayı: "Neden bu sonuç?", veri kaynağı ve tazelik | `#/hasta/P03` | hemşire, hekim |
| 3 | Mobil bildirim ve yanıt (telefon görünümü) | `#/bildirim/P03` | hemşire |
| 4 | Geri bildirim ve itiraz akışı | `#/itiraz` | hemşire, hekim, kalite |
| 5 | Yönetici izleme paneli ve güvenli mod | `#/izleme` | kalite yöneticisi |
| 6 | Hasta ve yakını bilgilendirme, KVKK başvurusu | `#/hasta-bilgi` | herkes |
| 7 | Model kartı, veri kaynakları, eşik geçmişi | `#/model-karti` | hemşire, hekim, kalite |
| 8 | Denetim kaydı | `#/kayitlar` | kalite yöneticisi |
| 9 | Eşik yönetimi ve etki raporu | `#/esik` | kalite yöneticisi (teknik sorumlu + Klinik Direktör adımları) |
| 10 | Veri kalitesi kontrol paneli | `#/veri-kalitesi` | kalite yöneticisi |
| 11 | İnteraktif veri sözlüğü | `#/veri-sozlugu` | hemşire, hekim, kalite yöneticisi |

**Veri soy ağacı demosu** için Hemşire → Servis panosu → Yatak 3 → Verinin Yolculuğu yolunu izleyin. Üç kaynağı ve işlem adımlarını seçin. Yanıt kaydettikten sonra İnsan kararı ve Denetim kaydı adımlarına tekrar bakın. Yatak 15 birim karantinasını, Yatak 17 eksik ölçümü gösterir. Akış mevcut skorun hesaplanmasını ve kayıtlı olayları yan yana sunar. Geçmiş skorların değişmez bir arşivi tutulmaz.

**Veri sözlüğü demosu** için Veri sözlüğü menüsünde `hr` arayın ve Nabız satırını açın. Tanımı, birimi, sorumlu rolü ve prototipin kabul aralığını inceleyin. **Temizle** ile aramayı sıfırlayın. **Laboratuvar** ve **Skora girmez** filtrelerini birlikte seçtiğinizde potasyum ve CRP görünür. Sözlük hasta değerlerini göstermez. Sorumlu roller prototip için önerilmiştir.

**Veri kalitesi demosu** için Kalite yöneticisi → Veri kalitesi yolunu izleyin. Eksik ölçüm satırında **Sorumluya ata** düğmesine basın. Durum filtresinde **Atandı** seçeneğini açıp incelemeyi tamamlayın. İşlemleri Denetim kaydı ekranında görebilirsiniz. CSV tüm kontrollerin özetini içerir.

Panel servisteki son ölçümleri ve simülasyon saatine kadar gelen laboratuvar sonuçlarını kullanır. İzleme sayfasındaki hazır özetle kapsamı farklıdır. Takip sorun türü bazında yapılır. Atamalar yereldir ve hasta verilerini değiştirmez.

**Denetim kaydı demosu** için Kalite yöneticisi → Denetim kaydı yolunu izleyin. Olay türü seçin veya arama kutusuna `Yatak 3` yazın. **Temizle** tüm kayıtları geri getirir. Gizli kişi kimlikleri aramada bulunmaz.

**Bilgilendirme metnini yazdırmak** için Hasta bilgisi ekranındaki **Yazdır** düğmesini kullanın. Menü ve başvuru formu kâğıda çıkmaz.

Erişim iki düzeyde kontrol edilir (Yönetişim Dosyası Bölüm 6):

- **Ekran düzeyi (rol):** Rolün göremediği bir ekrana gidilirse "erişiminiz yok" sayfası çıkar.
- **Hasta düzeyi (ABAC):** Rol yetmez; servis ataması, vardiya ve tedavi ilişkisi de kontrol edilir. Panodaki "Başka servisten hasta aç" kartındaki H1-DAH-04 Yatak 22'yi hemşire açamaz (servis ataması farklı), nöbetçi hekim açabilir. Hemşire gerekçe yazarak **acil erişim (break-glass)** açabilir; bu erişim kayda yazılır ve KVKK irtibat kişisine raporlanacağı belirtilir.

Ekranların yönetişim kararlarıyla eşleşmesi: [`docs/yonetisim-ekran-eslemesi.md`](docs/yonetisim-ekran-eslemesi.md)
Ana senaryodaki kullanıcı yolculuğu: [`docs/ekran-akisi.md`](docs/ekran-akisi.md)

## Sunum için demo akışı

**Kısa akış (yaklaşık 4 dakika):**

1. **Hemşire** rolüyle girin ve sistem bildirimini okuyun. Servis panosunda Yatak 3 en üsttedir; durum "yanıt bekleniyor (30 dk)".
2. Yatak 3'ü açın. "Neden bu sonuç?" paneli, veri tazeliği tablosu, 24 saatlik eğilim ve yanıt penceresi görünür.
3. **Mobil bildirim görünümü**ne geçin. Kilit ekranında yalnızca baş harfler var. Yanıtı gerekçesiz kaydetmeyi deneyin: sistem izin vermez.
4. Panoya dönün: Yatak 12 (bayat veri, skor yok), Yatak 17 (solunum sayısı girilmemiş), Yatak 5 ve 9 (kapsam dışı), Yatak 16 (nabız 300, skora alınmadı), Yatak 15 (birimsiz potasyum, karantinada).
5. **Kalite yöneticisi** rolüyle girin. İzleme panelinde adillik ihlali (18–44 yaş), laktat kayması ve alarm yükü ihlali görünür. **Güvenli moda geç** düğmesiyle modeli kapatın, sonra hemşire rolünde panonun NEWS2'ye göre sıralandığını gösterin.
6. **Hasta / yakını** ekranında aydınlatma metnini ve başvuru formunu gösterin.

**Ek sahneler (zaman kalırsa ya da soru gelirse):**

- **Eksik vital:** Yatak 17’nin NEWS2 hücresinde “eksik” yazar. Hasta detayında eksik solunum sayısını kontrol edin. Risk %13 görünür ama belirsizlik aralığı %9–35'tir ve bildirim eşiğini geçer. "Eksik değer normal değer değildir" kartı, solunum sayısı ölçülünce riskin hangi aralığa düşeceğini gösterir.
- **ABAC ve acil erişim:** Hemşire rolünde panodaki "H1-DAH-04 · Yatak 22" düğmesine basın. Hangi kuralın sağlanmadığı görünür. Gerekçeyle acil erişim açın; hasta ekranında kırmızı uyarı şeridi çıkar. Sonra hekim rolüyle aynı hastayı açın: nöbetçi hekim olduğu için kurallara uygundur.
- **Yanıtsız uyarı:** Mobil bildirim ekranında "30 dakika ileri sar" düğmesine basın. Panoda Yatak 3 "yanıtsız · sistem sinyali" olur; kayıtta kişi alanı boştur.
- **Eşik yönetimi:** Kalite rolünde *Eşik yönetimi* ekranında eşiği %20'ye çekin: alarm bütçesi aşılır ve Klinik Direktör onayı kilitlenir. %35'i önerip onaylayın: pano ve model kartı yeni eşiği kullanır. Hiçbir eşiğin adillik ölçütünü bütçeyle birlikte sağlamadığını gösterin.
- **Sessiz hata:** İzleme panelinde "vital akışını kes" ve "60 dakikaya ilerlet" düğmeleri: önce tüm ekranlarda kırmızı uyarı, sonra otomatik güvenli mod ve S1 olayı.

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
tests/                          Yönetişim kuralı testleri (tarayıcı + Node)
```

## "Model" nasıl çalışıyor?

Yönetişim Dosyası'nda seçilen model türü, açıklaması kesin olan toplamsal bir modeldir (Explainable Boosting Machine). Prototip bu yapıyı sabit kurallarla taklit eder:

```
logit = −4,2 + Σ katkı(bulgu)        risk = 1 / (1 + e^(−logit))
```

Her bulgu için parça parça bir puan tablosu vardır (ör. solunum sayısı 21–24 ise +0,6; 25 ve üstü ise +1,3). "Neden bu sonuç?" panelindeki çubuklar bu katkıların kendisidir; yaklaşık bir açıklama değildir. Katsayılar örnek amaçlıdır, klinik geçerlilik iddiası yoktur.

Yönetişim kuralları skordan önce uygulanır:

- 18 yaş altı ve gebe hastalarda skor üretilmez (kapsam dışı).
- Girilmemiş ya da geçersiz bir temel vital normal sayılmaz: nokta tahmine girmez, eksik bilgi olarak listelenir, olası en kötü katkısı belirsizlik aralığının üst sınırına eklenir ve hasta panoda öne alınır.
- Palyatif bakım kararı olan hastalarda bildirim kapalıdır.
- Son vital 6 saatten eskiyse skor yerine "ölçüm gerekiyor" gösterilir.
- Fizyolojik aralık dışındaki değerler (ör. nabız 300) skora alınmaz ve kontrol uyarısı çıkar.
- Birimi tanımsız laboratuvar sonucu karantinaya alınır; mg/dL gibi bilinen birimler SI birimine çevrilir.
- Belirsizlik bandı eksik bilgi arttıkça genişler (prototipte basit bir kural).

NEWS2, Royal College of Physicians (2017) puanlamasıyla modelden bağımsız hesaplanır. Yedi bileşenden biri eksik veya geçersizse toplam ve klinik yanıt üretilmez. Panoda “eksik” görünür. Güvenli modda bu kayıt NEWS2 bildirimi tetiklemez. Tüm ölçümleri normal ve tam olan hastada 0 geçerli bir toplamdır.

## Sentetik veri nasıl üretildi?

Hiçbir gerçek kişi verisi kullanılmadı. Veri, `scripts/sentetik_veri_uret.py` betiğiyle sabit bir tohumla (2027) üretilir; her çalıştırmada aynı çıktı oluşur:

```bash
python3 scripts/sentetik_veri_uret.py
```

- **Senaryo hastaları (12 kişi):** Her biri Yönetişim Dosyası'ndaki bir kararı göstermek için elle tanımlandı: kötüleşen hasta, bayat veri, gebe ve 18 yaş altı hasta, palyatif bakım, eksik laboratuvar, birimi tanımsız sonuç, imkânsız nabız değeri, ileri yaş, girilmemiş solunum sayısı (Yatak 17).
- **Komşu servis hastası (1 kişi):** H1-DAH-04 Yatak 22, ABAC reddini ve acil erişimi göstermek için. Öyküsü GB-198 itirazındaki KOAH hastasıyla aynıdır.
- **Sonradan eklenen hastalar:** Yatak 17 ve Yatak 22, rastgele sayı sırası bozulmasın diye dolgu hastalardan sonra üretilir; böylece önceki hastaların verisi birebir aynı kalır.
- **Dolgu hastalar (5 kişi):** Stabil vital bulgularla rastgele üretildi. Yaş dört gruptan (18–44, 45–64, 65–79, 80+) seçilir.
- **Gece toplu giriş:** Bazı gece ölçümlerinin giriş zamanı vardiya sonuna (07:50) ayarlandı; vakadaki "gece girişleri gecikmeli" sorununu gösterir.
- **İsimler:** Yaygın Türkçe ad ve soyadlarından rastgele birleştirildi. Aynı serviste iki hastanın aynı adı taşımaması sağlandı.
- **İzleme paneli verileri:** Haftalık PPV, duyarlılık, kayma (PSI), alt grup duyarlılığı, 30 dakika içinde yanıt oranı ve eşik etki tablosu (`izleme.esik_etki`), panelin eşik ihlallerini nasıl gösterdiğini sergilemek için elle seçilmiş sentetik değerlerdir.

**Temsil kontrolü:** Betik sonunda yaş aralığı ve cinsiyet dağılımı yazdırılır. İlk sürümde cinsiyet rastgele seçiliyordu ve 16 hastanın 11'i erkek çıktı. Senaryo hastaları erkek ağırlıklı olduğu için dolgu hastaların cinsiyeti dengelendi (servisteki 17 hastanın son dağılımı: 9 kadın, 8 erkek). Sentetik veride de temsil sorunu olabileceğini bu yüzden açıkça kontrol ediyoruz.

## Testler

`tests/` klasöründeki 50 test, README'deki yönetişim kurallarının skor motorunda gerçekten uygulandığını sentetik veriyle sınar: kapsam dışı hastalar, bayat veri, eksik ve geçersiz vitaller, laboratuvar karantinası, açıklama katkıları, eşik ve NEWS2.

- **Tarayıcıda:** `tests/index.html` dosyasını açın.
- **Terminalde:** `node tests/calistir.js` (bir test başarısız olursa çıkış kodu 1 olur).

`js/model.js` dosyasında bir kuralı değiştirdiyseniz testleri yeniden çalıştırın.

## Bilinen sınırlamalar

- Yönetişim Dosyası 8 laboratuvar testi öngörür; prototip sadeleştirme için yalnızca laktat, kreatinin ve lökositi skora katar (potasyum ve CRP ekranda bilgi olarak görünür).
- Gerçek kimlik doğrulama yoktur; rol seçimi yalnızca gösterim içindir. Eşik yönetiminde teknik sorumlu ve Klinik Direktör adımları aynı kalite rolünde gösterilir; gerçekte iki ayrı kişi ve oturumdur.
- "30 dakika ileri sar" ve "vital akışını kes" düğmeleri demo içindir; simülasyon saati değişmez.
- Simülasyon saati 14.10.2027 09:10'a sabitlenmiştir; süreler bu ana göre hesaplanır.
- Durum yalnızca kullanılan tarayıcıda tutulur; iki kişi aynı veriyi paylaşmaz.
- Masaüstü ekranlar için tasarlandı; mobil bildirim ekranı telefon çerçevesi içinde gösterilir.

## Katkı

Her grup üyesinin depoya en az bir anlamlı katkısı (commit) olmalıdır. Kod dışı katkılar (belgeler, kullanıcı testi notu, tasarım gerekçesi) de `docs/` altında commit edilir.

## Lisans

MIT. Ayrıntılar için `LICENSE` dosyasına bakın.
