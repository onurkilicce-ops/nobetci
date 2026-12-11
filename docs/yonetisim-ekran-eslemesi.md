# Yönetişim–Ekran Eşleme Tablosu

Her ekranın Yönetişim Dosyası'ndaki hangi bulguya ya da karara yanıt verdiği. "Öğe" sütunu, yönergedeki prototip yönetişim öğelerinin numarasıdır:
1 YZ bildirimi · 2 "Neden bu sonuç?" · 3 İnsan onayı ve geçersiz kılma · 4 İtiraz / düzeltme · 5 Aydınlatma ve amaç · 6 Belirsizlik · 7 Yönetici izleme · 8 Veri kaynağı ve tazelik

Prototip sekiz öğenin **sekizini de** içerir.

## Özet: öğe → ekran

| Öğe | Nerede? |
|---|---|
| 1 YZ bildirimi | Ekran 0 (ilk kullanım modalı), üst çubuktaki "YZ destekli karar desteği · karar ekibindir" rozeti, Ekran 3 ("Bu bir öneridir, karar değildir"), Ekran 6 |
| 2 "Neden bu sonuç?" | Ekran 2 (katkı çubukları, ilk 3 neden, "Skor nasıl hesaplandı?"), Ekran 3 (ilk 3 neden) |
| 3 İnsan onayı ve geçersiz kılma | Ekran 2 ve 3 (yapılandırılmış yanıt; geçersiz kılmada gerekçe zorunlu), Ekran 8 (kayıt) |
| 4 İtiraz / düzeltme | Ekran 2 ve 3 ("Veri hatalı"), Ekran 4 (akış ve durum), Ekran 6 (KVKK başvurusu) |
| 5 Aydınlatma ve amaç | Ekran 6 (sade dil), Ekran 0 (YZ bildirimi), Ekran 3 (kayıt politikası notu) |
| 6 Belirsizlik | Ekran 1 ve 2 (belirsizlik bandı, eksik bilgi listesi), "ölçüm gerekiyor" durumu, kapsam dışı durumu |
| 7 Yönetici izleme | Ekran 5 (PPV, duyarlılık, NEWS2 karşılaştırması, adillik, kayma, alarm yükü, kalibrasyon, veri kalitesi, olaylar, güvenli mod) |
| 8 Veri kaynağı ve tazelik | Ekran 1 (tazelik sütunu, toplu giriş uyarısı), Ekran 2 (kaynak, ölçüm ve giriş zamanı, birim dönüşümü, karantina), Ekran 7 (kaynak akış durumu) |

## Ayrıntılı eşleme

| Ekran | Ekrandaki öğe | Öğe no | Yanıt verdiği bulgu / karar | Dosya bölümü |
|---|---|---|---|---|
| 0 Giriş | Rol seçimi; her rolün farklı ekran görmesi | – | Erişim tedavi ilişkisine ve role bağlıdır (ABAC) | 6 |
| 0 Giriş | İlk kullanımda YZ bildirimi: ne yapar, ne yapmaz, sınırları, kayıt politikası | 1, 5 | Klinik direktör: "Hekim nedenini görmeden güvenmez"; AI Act Md. 13 şeffaflık | 1, 8 |
| 1 Pano | Risk yerine olasılık ve belirsizlik bandı; eşik çizgisi | 6 | Skor bir olasılıktır, tanı değildir (iş sözlüğü: "Risk skoru") | 4, 8 |
| 1 Pano | NEWS2 her satırda; ≥ 5 ise "protokol gereği değerlendirme" | – | Nöbetçi NEWS2'nin yerine değil yanında çalışır | 1, 8 |
| 1 Pano | "Ölçüm gerekiyor": 6 saatten eski veride skor yok | 6, 8 | "Bayat veri düşük risk değildir"; tamlık boyutu | Özet, 3 |
| 1 Pano | "Toplu giriş: 6 sa 10 dk gecikme" uyarısı | 8 | Gece vitallerinin vardiya sonunda toplu girilmesi; kalite metriği 1 | 3 |
| 1 Pano | Kapsam dışı (gebe, 18 yaş altı) ve palyatif satırlar | 6 | Model kartı kullanım dışı alanlar; etiket dışlama kuralları | 7, 8 |
| 1 Pano | Alarm bütçesi göstergesi (1 / 2) | – | Başhemşire: "Günde 40 alarm çalıyor"; alarm bütçesi kararı | 1, 5 |
| 2 Detay | "Neden bu sonuç?" katkı çubukları, klinik dille ilk 3 neden | 2 | Toplamsal model: açıklama kesin, yaklaşık değil | 8 |
| 2 Detay | Yaşın katkısı ayrı satır olarak görünür | 2 | Yaş meşru ama korunan özellik; 80+ fazla temsil | 7 |
| 2 Detay | Veri kaynağı tablosu: kaynak, ölçüm zamanı, giriş zamanı, gecikme | 8 | Veri sözleşmesi: ölçüm ve giriş zamanı ayrı alanlar | 4 |
| 2 Detay | "dönüştürüldü: 1,6 mg/dL" ve "karantina" rozetleri | 8 | mg/dL ↔ mmol/L akışta düzeltilir; birimsiz sonuç reddedilir (metrik 3) | 3 |
| 2 Detay | "Nabız 300 skora alınmadı, kontrol edin" | 8 | Fizyolojik geçerlilik (metrik 6) | 3, 4 |
| 2 Detay | "Kullanılmayan kaynaklar" notu; CRP "modelde kullanılmıyor" | 5 | Notlar, monitör verisi, ölçüm sıklığı ve sigorta bilerek dışarıda | 2, 7 |
| 2 Detay | "Yanıt ver / geçersiz kıl", "Veri hatalı bildir" | 3, 4 | İnsan gözetimi noktası 1 ve 2 | 1 |
| 3 Bildirim | Kilit ekranında yalnızca yatak no ve baş harfler | 5 | Maskeleme kararı | 6 |
| 3 Bildirim | Yapılandırılmış yanıt; geçersiz kılma ve "veri hatalı" için gerekçe zorunlu | 3 | "Dikkate alındı mı?" sorusu klinik değerlendirme kaydına dönüştü (iş sözlüğü: "Uyarı yanıtı") | 1, 4 |
| 3 Bildirim | "Bireysel performans değerlendirmesinde kullanılmaz" notu | 5 | Kayıtların kullanımı çatışması ve kuralı | 5 |
| 3 Bildirim | 4 saat tekrar kuralı, alarm bütçesi | – | İş sözlüğü: "Bildirim" | 4 |
| 3 Bildirim | "Bu bildirimi kim alır?" | – | Personel ve rol ana veri varlığıdır | 2 |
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
| 6 Hasta bilgisi | Sade dilde amaç, kullanılan ve kullanılmayan veri, kararın ekipte olduğu | 5, 1 | Aydınlatma soruları 1, 2, 5 | 6 |
| 6 Hasta bilgisi | KVKK m.11 başvuru formu, 30 gün | 4 | Aydınlatma sorusu 3 | 6 |
| 7 Model kartı | Amaç, kullanım dışı alanlar, sınırlamalar, kabul ölçütleri | 1 | Model kartı taslağı | 8 |
| 7 Model kartı | Veri kaynakları ve akış durumu; 30/60 dk kesinti kuralı | 8 | Sözleşme SLA alanı; sessiz hata izleme | 4, 8 |
| 7 Model kartı | Eşik ve sürüm geçmişi, onaylayan | – | RACI faaliyet 1 ve 2 | 5 |
| 8 Denetim kaydı | Her işlem değiştirilemez kayıtta; hasta yalnızca takma kimlikle | – | AI Act Md. 12; takma adlandırma | 6 |
| 8 Denetim kaydı | Kişi kimlikleri varsayılan gizli; açmak için olay no + gerekçe | 5 | Kayıtların kullanımı kuralı | 5 |
