# Tasarım gerekçesi

Nöbetçi'nin arayüzü tek bir soruya göre tasarlandı: gece vardiyasında, 40 alarmın arasında, yorgun bir hemşire bu ekrana 10 saniye bakarsa doğru kararı daha hızlı verebilir mi? Aşağıdaki altı ilke bu sorudan ve Yönetişim Dosyası'ndaki kararlardan çıktı.

## 1. Skor bir olasılıktır, puan değil

Riski "86/100" gibi bir puanla değil, belirsizlik aralığıyla birlikte bir olasılık olarak gösteriyoruz ("%86, aralık %82–89"). Hasta detayında bu sayı bir cümleye çevriliyor: "bu bulgulara sahip her 10 hastadan yaklaşık 9'unda…". Gerekçe: Yönetişim Dosyası'ndaki iş sözlüğü, risk skorunu kalibre edilmiş bir olasılık olarak tanımlıyor. Puan gibi okunan bir sayı, kullanıcıyı "86 yüksek mi?" diye düşündürür; olasılık ise ne beklemesi gerektiğini söyler.

**Bilerek yapmadığımız:** Tek bir trafik ışığı rengiyle yetinmedik. Renk her zaman bir simge (▲ ◆ ●) ve bir kelimeyle (Yüksek, İzle, Düşük) birlikte geliyor; renk körü kullanıcılar ve siyah-beyaz çıktılar için.

## 2. Bayat veri düşük risk değildir

En önemli tasarım kararımız, 6 saatten eski veride skoru **göstermemek**. Yatak 12'nin satırında "%3" yerine "Skor yok: son vital 7 sa 30 dk önce. Ölçüm yapın." yazıyor ve satır, düşük riskli hastaların değil, yüksek riskli hastaların hemen altında sıralanıyor. Gerekçe: Vakada gece vitallerinin gecikmeli girildiği biliniyor. Eski veriyle hesaplanan düşük bir skor, sistemin en tehlikeli hatasıdır, çünkü güven verir. Aynı mantıkla, vardiya sonunda toplu girilen ölçümler panoda ayrıca işaretleniyor.

## 3. Açıklama kısa, kesin ve klinik dilde

"Neden bu sonuç?" paneli üç katmanlı: önce klinik dilde ilk üç neden ("Solunum sayısı 26/dk, beklenen 12–20"), sonra tüm katkıların çubukları, en sonda isteyen için tam hesap. Mobil bildirimde yalnızca ilk katman var. Gerekçe: Hemşire 10 saniyede ilk katmanı okur; hekim tırmanma sırasında ikinciye bakar; denetçi üçüncüyü ister (Bölüm 8, açıklama düzeyleri tablosu). Toplamsal model seçtiğimiz için çubuklar yaklaşık bir tahmin değil, skorun kendisidir. Bu, klinik direktörün "nedenini görmeden güvenmem" şartına doğrudan yanıttır.

Yaşın katkısı da ayrı bir satır olarak görünüyor. Model ileri yaşa yaslanıyorsa bunu saklamıyoruz; kullanıcı riskin ne kadarının fizyolojiden, ne kadarının yaştan geldiğini görebilmeli (Bölüm 7).

## 4. İnsan kararı zahmetsiz ama kayıtlı

Bildirim yanıtı üç seçenekten oluşuyor ve tek ekranda bitiyor. "Aksiyon aldım" için birkaç kutu işaretlemek yeterli; geçersiz kılma ve "veri hatalı" için kısa bir gerekçe zorunlu. Gerekçe: Yönetimin istediği "dikkate alındı mı?" bilgisini toplamamız gerekiyor, ama bunu hemşirenin aleyhine çeviremeyiz. Bu yüzden her yanıt ekranında "bireysel performans değerlendirmesinde kullanılmaz" notu var. Denetim kaydında kişi kimlikleri varsayılan olarak gizli ve yalnızca olay numarasıyla açılabiliyor (Bölüm 5).

**Bilerek yapmadığımız:** Sistem hiçbir şeyi kendiliğinden başlatmıyor; hızlı yanıt ekibini otomatik çağırmak gibi bir özellik eklemedik. Karar ve sorumluluk klinisyende kalmalı (Bölüm 1).

## 5. Gizlilik varsayılandır

Kilit ekranındaki bildirimde ad ve tanı yok, yalnızca yatak numarası ve baş harfler var. Kalite yöneticisi hasta adlarını hiç görmüyor; izleme paneli yalnızca toplu sayılar gösteriyor. Rolün yetkisi olmayan bir ekrana gidildiğinde bunun nedenini açıklayan bir sayfa çıkıyor. Gerekçe: Bölüm 6'daki maskeleme ve ABAC kararları.

## 6. Sistem kendi sınırlarını ve arızasını söyler

Kapsam dışı hastalarda (gebe, 18 yaş altı) model sessizce çalışmak yerine "bu grup için geçerli değil" diyor. Güvenli mod açıldığında her ekranın üstünde turuncu bir şerit çıkıyor ve pano NEWS2'ye göre sıralanıyor. Gerekçe: Bir yapay zeka ürününün en kötü hatası sessiz hatadır. Kullanıcı, sistemin ne zaman güvenilmez olduğunu sistemin kendisinden öğrenmeli (Bölüm 8, olay yönetimi).

## Ödünleşimler

| Karar | Kazandığımız | Kaybettiğimiz |
|---|---|---|
| Bayat veride skor yok | Yanlış güven önlenir | Hemşire bazen "bilgi yok" ekranıyla karşılaşır; ölçüm yükü artabilir |
| NEWS2'yi her yerde göstermek | Alışılmış, doğrulanmış bir referans; güvenli moda geçiş kolay | İki sayının çeliştiği durumlar (ör. Yatak 14: model düşük, NEWS2 5). Bunu saklamak yerine NEWS2 protokolünün geçerli olduğunu açıkça yazıyoruz |
| Geçersiz kılmada zorunlu gerekçe | Model ve eşik iyileştirmesi için veri | Her yanıt birkaç saniye uzar |
| Kilit ekranında maskeleme | Gizlilik | Hemşire hastayı tanımak için bildirimi açmak zorunda |

## Kullanıcı testinden sonra yapılan değişiklikler

Kullanıcı testi notu: [`kullanici-testi.md`](kullanici-testi.md). Testten öğrendiklerimizi ve prototipte değiştirdiklerimizi burada listeliyoruz.

| # | Gözlem (kim, ne zaman) | Yaptığımız değişiklik | Commit |
|---|---|---|---|
| 1 | … | … | … |
| 2 | … | … | … |
