# Yönetişim–Ekran Eşleme Tablosu

Her ekranın Yönetişim Dosyası'ndaki hangi bulguya ya da karara yanıt verdiği. "Öğe" sütunu, yönergedeki prototip yönetişim öğelerinin numarasıdır:
1 YZ bildirimi · 2 "Neden bu sonuç?" · 3 İnsan onayı ve geçersiz kılma · 4 İtiraz / düzeltme · 5 Aydınlatma ve amaç · 6 Belirsizlik · 7 Yönetici izleme · 8 Veri kaynağı ve tazelik

Prototip sekiz öğenin **sekizini de** içerir.

## Özet: öğe → ekran

| Öğe | Nerede? |
|---|---|
| 1 YZ bildirimi | Ekran 0 (ilk kullanım modalı), üst çubuktaki "Algoritmik karar desteği · karar ekibindir" rozeti, Ekran 3 ("Bu bir öneridir, karar değildir"), Ekran 6 |
| 2 "Neden bu sonuç?" | Ekran 2 (katkı çubukları, ilk 3 neden, "Skor nasıl hesaplandı?"), Ekran 3 (ilk 3 neden), Ekran 2 soy ağacı ("Verinin yolculuğu": risk hesaplama adımındaki katkılar) |
| 3 İnsan onayı ve geçersiz kılma | Ekran 2 ve 3 (yapılandırılmış yanıt; geçersiz kılmada gerekçe zorunlu; 30 dk yanıt penceresi), Ekran 8 (kayıt), Ekran 9 (eşik değişikliğinde Klinik Direktör onayı) |
| 4 İtiraz / düzeltme | Ekran 2 ve 3 ("Veri hatalı"), Ekran 4 (akış ve durum), Ekran 6 (KVKK başvurusu) |
| 5 Aydınlatma ve amaç | Ekran 6 (sade dil), Ekran 0 (sistem bildirimi), Ekran 3 (kayıt politikası notu), Ekran 6 yazdırma görünümü (servis posteri ve broşür için) |
| 6 Belirsizlik | Ekran 1 ve 2 (belirsizlik bandı, eksik bilgi listesi), "ölçüm gerekiyor" durumu, kapsam dışı durumu, eksik vital kartı ("ölçülürse risk ne olur?") |
| 7 Yönetici izleme | Ekran 5 (PPV, duyarlılık, NEWS2 karşılaştırması, adillik, kayma, alarm yükü, kalibrasyon, veri kalitesi, 30 dk yanıt oranı, veri akışı, olaylar, güvenli mod), Ekran 9 (eşik etki raporu), Ekran 10 (veri kalitesi kontrolleri ve inceleme takibi) |
| 8 Veri kaynağı ve tazelik | Ekran 1 (tazelik sütunu, toplu giriş uyarısı, "girilmedi" notu), Ekran 2 (kaynak, ölçüm ve giriş zamanı, birim dönüşümü, karantina), Ekran 7 (canlı kaynak akış durumu), tüm ekranlarda veri akışı kesintisi şeridi, Ekran 2 soy ağacı (kaynaktan karara her adım ve sorumlu rolü), Ekran 11 (alan tanımı, birim, kabul aralığı, skora girip girmediği) |

## Ayrıntılı eşleme

| Ekran | Ekrandaki öğe | Öğe no | Yanıt verdiği bulgu / karar | Dosya bölümü |
|---|---|---|---|---|
| 0 Giriş | Rol seçimi; her rolün farklı ekran görmesi | – | Erişim tedavi ilişkisine ve role bağlıdır (ABAC) | 6 |
| 0 Giriş | İlk kullanımda sistem bildirimi: ne yapar, ne yapmaz, sınırları, kayıt politikası | 1, 5 | Klinik direktör: "Hekim nedenini görmeden güvenmez"; AI Act Md. 13 şeffaflık | 1, 8 |
| 1 Pano | Risk yerine olasılık ve belirsizlik bandı; eşik çizgisi | 6 | Skor bir olasılıktır, tanı değildir (iş sözlüğü: "Risk skoru") | 4, 8 |
| 1 Pano | NEWS2 her satırda; ≥ 5 ise "protokol gereği değerlendirme" | – | Nöbetçi NEWS2'nin yerine değil yanında çalışır | 1, 8 |
| 1 Pano | "Ölçüm gerekiyor": 6 saatten eski veride skor yok | 6, 8 | "Bayat veri düşük risk değildir"; tamlık boyutu | Özet, 3 |
| 1 Pano | "Toplu giriş: 6 sa 10 dk gecikme" uyarısı | 8 | Gece vitallerinin vardiya sonunda toplu girilmesi; kalite metriği 1 | 3 |
| 1 Pano | Kapsam dışı (gebe, 18 yaş altı) ve palyatif satırlar | 6 | Model kartı kullanım dışı alanlar; etiket dışlama kuralları | 7, 8 |
| 1 Pano | Alarm bütçesi göstergesi (1 / 2) | – | Başhemşire: "Günde 40 alarm çalıyor"; alarm bütçesi kararı | 1, 5 |
| 1 Pano | "Eksik vital · ölçümü tamamlayın" ve "vital değeri kontrol edin" rozetleri; bu hastalar düşük riskli hastaların arasında kaybolmaz | 6, 8 | "Eksik vital, normal vital değildir"; metrik 5 (tamlık), metrik 6 (fizyolojik geçerlilik) | 3 |
| 1 Pano | "Yanıt bekleniyor (30 dk)" / "yanıtsız · sistem sinyali · kişiye atfedilmez" | 3 | İş sözlüğü: "Uyarı yanıtı"; kayıtların kullanımı kuralı | 4, 5 |
| 1 Pano | "Başka servisten hasta aç" (yalnızca yatak ve baş harfler) | 5 | Erişim tedavi ilişkisine bağlıdır | 6 |
| 2 Detay | "Neden bu sonuç?" katkı çubukları, klinik dille ilk 3 neden | 2 | Toplamsal model: açıklama kesin, yaklaşık değil | 8 |
| 2 Detay | Yaşın katkısı ayrı satır olarak görünür | 2 | Yaş meşru ama korunan özellik; 80+ fazla temsil | 7 |
| 2 Detay | Veri kaynağı tablosu: kaynak, ölçüm zamanı, giriş zamanı, gecikme | 8 | Veri sözleşmesi: ölçüm ve giriş zamanı ayrı alanlar | 4 |
| 2 Detay | "dönüştürüldü: 1,6 mg/dL" ve "karantina" rozetleri | 8 | mg/dL ↔ mmol/L akışta düzeltilir; birimsiz sonuç reddedilir (metrik 3) | 3 |
| 2 Detay | "Nabız 300 skora alınmadı, kontrol edin" | 8 | Fizyolojik geçerlilik (metrik 6) | 3, 4 |
| 2 Detay | "Kullanılmayan kaynaklar" notu; CRP "modelde kullanılmıyor" | 5 | Notlar, monitör verisi, ölçüm sıklığı ve sigorta bilerek dışarıda | 2, 7 |
| 2 Detay | "Yanıt ver / geçersiz kıl", "Veri hatalı bildir" | 3, 4 | İnsan gözetimi noktası 1 ve 2 | 1 |
| 2 Detay | "Eksik değer normal değer değildir" kartı: eksik vital ölçülürse riskin düşeceği aralıklar; eksik değerin en kötü katkısı belirsizlik üst sınırında | 2, 6 | Tamlık boyutu; toplamsal model sayesinde kesin hesap | 3, 8 |
| 2 Detay | Yanıt penceresi kutusu: son saat, kalan süre; süre dolunca "sistem sinyali" açıklaması | 3 | İş sözlüğü: "Uyarı yanıtı" | 4 |
| 2 Detay (ret) | Hasta düzeyinde ABAC kontrolü: rol, servis ataması, vardiya; sağlanmayan kural gösterilir ve kayda yazılır | – | "Yalnızca RBAC yetmez"; ABAC örnek kuralları 1 ve 2 | 6 |
| 2 Detay (ret) | Acil erişim (break-glass): neden, açıklama ve kayıt onayı zorunlu; hasta ekranında kırmızı şerit | 5 | ABAC kuralı 4: gerekçeyle açılır, ertesi gün KVKK irtibat kişisine raporlanır | 6 |
| 3 Bildirim | Kilit ekranında yalnızca yatak no ve baş harfler | 5 | Maskeleme kararı | 6 |
| 3 Bildirim | Yapılandırılmış yanıt; geçersiz kılma ve "veri hatalı" için gerekçe zorunlu | 3 | "Dikkate alındı mı?" sorusu klinik değerlendirme kaydına dönüştü (iş sözlüğü: "Uyarı yanıtı") | 1, 4 |
| 3 Bildirim | "Bireysel performans değerlendirmesinde kullanılmaz" notu | 5 | Kayıtların kullanımı çatışması ve kuralı | 5 |
| 3 Bildirim | 4 saat tekrar kuralı, alarm bütçesi | – | İş sözlüğü: "Bildirim" | 4 |
| 3 Bildirim | "Bu bildirimi kim alır?"; başka servisin hastası için bildirim bu telefona gitmez | – | Personel ve rol ana veri varlığıdır | 2 |
| 3 Bildirim | Yanıt penceresi ve "30 dakika ileri sar" demosu; yanıtsızlık kaydında kişi alanı boş | 3, 5 | "Yanıtsızlık suç değil sistem sinyalidir" | 4, 5 |
| 4 İtiraz | Hemşire itirazı → veri gözetmeni (2 iş günü) → örüntü varsa kurul | 4 | RACI faaliyet 4 | 5 |
| 4 İtiraz | Hasta başvurusu → KVKK irtibat kişisi (30 gün) | 4 | RACI faaliyet 5; KVKK m.11 | 5, 6 |
| 4 İtiraz | Durum adımları (Açık → İncelemede → Kapandı) | 4 | Her itirazın bir sahibi ve süresi var | 5 |
| 5 İzleme | PPV ve duyarlılık, NEWS2 duyarlılığıyla birlikte | 7 | Kabul ölçütü: NEWS2'den ≥ 5 puan üstünlük; PPV hedefi | 8 |
| 5 İzleme | Alt grup duyarlılığı ve ±5 puan bandı; küçük örneklem işareti | 7 | Fırsat eşitliği metriği | 7 |
| 5 İzleme | Alarm yükü (servis bazında, bütçe çizgisi) | 7 | Alarm bütçesi | 1, 8 |
| 5 İzleme | PSI kayması; laktat ihlali ve nedeni | 7 | Kayma izleme planı | 8 |
| 5 İzleme | Kalibrasyon grafiği | 7 | Grup içi kalibrasyon ikincil metriği | 7, 8 |
| 5 İzleme | Geçersiz kılma gerekçeleri | 7 | Haftalık gerekçe incelemesi (insan gözetimi noktası 3) | 1, 8 |
| 5 İzleme | Veri kalitesi tablosu: değer, eşik, durum, sorumlu rol | 7 | Metrik–eşik–eylem–sorumlu tablosu | 3 |
| 5 İzleme | Açık olaylar (S2, S3) | 7 | Olay yönetimi düzeyleri | 8 |
| 5 İzleme | Güvenli moda geçiş (önceden yetkili, gerekçe zorunlu) ve KD onaylı dönüş | 3, 7 | "Hız mı, onay mı?" çatışması | 5, 8 |
| 5 İzleme | 30 dakika içinde yanıt oranı, servis düzeyinde; en düşük oran alarm bütçesini aşan serviste | 7 | Yanıtsızlık sistem sinyalidir; bireysel rapor yok | 4, 5 |
| 5 İzleme | Veri akışı kartı: 30 dk'da tüm ekranlarda uyarı şeridi, 60 dk'da otomatik güvenli mod ve S1 olayı; akış düzelse de dönüş KD onayıyla | 7, 8 | İzleme planı: "Veri akışı kesintisi (sessiz hata)"; olay yönetimi S1 | 5, 8 |
| 6 Hasta bilgisi | Sade dilde amaç, kullanılan ve kullanılmayan veri, kararın ekipte olduğu | 5, 1 | Aydınlatma soruları 1, 2, 5 | 6 |
| 6 Hasta bilgisi | KVKK m.11 başvuru formu, 30 gün | 4 | Aydınlatma sorusu 3 | 6 |
| 6 Hasta bilgisi | Yazdırma görünümü: bilgilendirme metni kâğıda çıkar, menü ve başvuru formu çıkmaz | 5 | Aydınlatma sorusu 2: servis posteri ve broşür | 6 |
| 7 Model kartı | Amaç, kullanım dışı alanlar, sınırlamalar, kabul ölçütleri | 1 | Model kartı taslağı | 8 |
| 7 Model kartı | Veri kaynakları ve akış durumu; 30/60 dk kesinti kuralı | 8 | Sözleşme SLA alanı; sessiz hata izleme | 4, 8 |
| 7 Model kartı | Eşik ve sürüm geçmişi, onaylayan; onaylanan eşik değişiklikleri ve sağlanmayan ölçütler | – | RACI faaliyet 1 ve 2 | 5 |
| 8 Denetim kaydı | Her işlem değiştirilemez kayıtta; hasta yalnızca takma kimlikle | – | AI Act Md. 12; takma adlandırma | 6 |
| 8 Denetim kaydı | Kişi kimlikleri varsayılan gizli; açmak için olay no + gerekçe | 5 | Kayıtların kullanımı kuralı | 5 |
| 8 Denetim kaydı | Acil erişim sayacı | – | Break-glass erişimleri KVKK irtibat kişisine raporlanır | 6 |
| 8 Denetim kaydı | Arama ve olay türü filtresi; gizli kişi kimlikleri aramada bulunmaz | 5 | Kayıtların kullanımı kuralı; AB 2024/1689 Madde 12 | 5, 6 |
| 9 Eşik yönetimi | Kaydırıcıyla eşik dene; alarm bütçesi, PPV, duyarlılık, NEWS2 üstünlüğü ve alt grup farkı yürürlükteki eşikle yan yana | 7 | RACI faaliyet 1; "Teknik derinlik" çatışması: etki raporu olmadan KD onay veremez | 5, 8 |
| 9 Eşik yönetimi | Alarm bütçesini aşan eşik onaylanamaz | 3 | "Hassasiyet mi, alarm yükü mü?": KD kısıtı tek başına değiştiremez | 5 |
| 9 Eşik yönetimi | "Hiçbir eşik beş ölçütü birlikte sağlamıyor": adillik sorunu eşikle çözülmez (S2-0418) | 7 | Fırsat eşitliği metriği | 7 |
| 2 Detay | "Verinin yolculuğu" soy ağacı: üç kaynak (hemşire girişi, laboratuvar, HBYS) → veri kalite kontrolü → standardizasyon → risk hesaplama → risk skoru → hemşire bildirimi → insan kararı → denetim kaydı; her adımın sorumlu rolü | 2, 8 | Kaynaktan karara soyağacı; hemşirenin yanıtı da soyağacına girer | 4 |
| 2 Detay | Soy ağacında eksik değerler "normal kabul edilmez" diye gösterilir; birim dönüşümleri ve karantinadaki laboratuvar sonuçları ayrı adımda | 6, 8 | Tamlık ve tutarlılık; akışta yapılan her düzeltme soyağacına yazılır | 3, 4 |
| 10 Veri kalitesi | Dört kontrol (eksiksiz kayıt, güncel ölçüm, geçerlilik, birim uyumu): sorunlu kayıt sayısı, sorumlu rol ve eylem | 7, 8 | Metrik–eşik–eylem–sorumlu tablosu (metrik 2, 3, 5, 6) | 3 |
| 10 Veri kalitesi | "Sorumluya ata" → Atandı → İncelendi takibi; her işlem denetim kaydında; CSV özeti | 7 | Veri gözetmeninin kalite metriklerini izleme ve karantinayı temizleme sorumluluğu; RACI faaliyet 6 ve 7 | 3, 5 |
| 11 Veri sözlüğü | Her alanın tanımı, tipi, birimi, kabul aralığı, skora girip girmediği ve sorumlu rolü; arama ve filtre | 5, 8 | İş sözlüğü ve veri sözleşmesi (şema, anlam, kalite kuralları) | 4 |
| 11 Veri sözlüğü | Skora girmeyen alanlar (ör. potasyum, CRP) ayrıca işaretli | 5 | Bilerek kullanılmayan veriler | 2, 7 |
| 9 Eşik yönetimi | Teknik sorumlu ve Klinik Direktör adımları ayrı kartlarda (görev ayrılığı) | 3 | Model sahibi ile teknik sorumlunun ayrı kişiler olması | 5 |
| 10 Veri kalitesi | Eksiksizlik, güncellik, geçerlilik ve birim uyumu için uygun kayıt oranları ve kimlik bilgisi içermeyen CSV | 7 | Servis verisinden hesaplanan kontroller ve önerilen işlemler | 3 |
| 10 Veri kalitesi | Sorun türüne göre sorumluya atama, incelemeyi tamamlama ve yeniden açma | 3 | Her durum değişikliği denetim kaydına yazılır | 5, 8 |
| 2 Hasta detayı · Verinin Yolculuğu | Kaynaktan kalite kontrolüne, skor katkılarına ve insan kararına uzanan etkileşimli veri soy ağacı | 7 | Hasta ve servis bazında kayıtlar, kaynak değerleri ve sorumlu roller | 3, 4, 5, 8 |
| 11 Veri sözlüğü | Alan adı ve koduyla arama, kaynak ve model kullanımına göre filtreleme | 7 | Alan tanımı, birim, veri tipi, sorumlu rol ve kalite kuralı birlikte gösterilir. Ölçüm ve kayıt zamanları ayrılır. | 3, 4, 5 |

## Prototipte olup Yönetişim Dosyası'na işlenmesi gerekenler

Aşağıdaki kurallar prototipte uygulandı ama Yönetişim Dosyası'nda henüz açıkça yazılı değil. Dosya ile ürünün birbirine bağlı kalması için ilgili bölümlere eklenmelidir:

| Prototipteki kural | Eklenecek yer |
|---|---|
| 30 dakika içinde yanıt oranı, servis düzeyinde izlenir; eşik %80, sorumlu Hemşirelik Hizmetleri Müdürü (öneri) | Bölüm 8, kayma ve izleme planı tablosu |
| Eksik ya da geçersiz vitalin (beş temel vital, bilinç, oksijen desteği) olası en kötü katkısı belirsizlik aralığına eklenir; NEWS2 eksik ölçümde kısmi toplamla hesaplanmaz; bu hasta panoda, güvenli modda da, ölçüm isteyen satır olarak öne alınır | Bölüm 3 (tamlık, metrik 5) ve Bölüm 8 (açıklama düzeyleri) |
| Eşik etki raporunun içeriği: bildirim yükü, PPV, duyarlılık, NEWS2 üstünlüğü, alt grup farkı | Bölüm 5, "Teknik derinlik" çatışması |
| 30 dakikada yanıtlanmayan bir bildirimde ne olacağı (yeniden bildirim mi, servis sorumlu hemşiresine tırmanma mı) | Bölüm 1 (insan gözetimi) ya da Bölüm 4 (iş sözlüğü, "Uyarı yanıtı"). Prototip şu an yalnızca panoda işaretliyor; tırmanma kuralı grup kararı gerektirir |
