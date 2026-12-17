# Ekran akışı diyagramı

Ana senaryo: gece toplu girilen vital bulgulardan sonra Yatak 3'teki hastanın riski eşiği aşıyor. Sorumlu hemşire bildirimi alıyor, gerekçeyi görüyor, hastayı değerlendiriyor ve yanıtını kaydediyor. Kalite yöneticisi aynı olayı toplu izleme panelinde görüyor.

GitHub, aşağıdaki Mermaid kodunu otomatik olarak diyagram olarak gösterir.

```mermaid
flowchart TD
    A([Giriş: rol seçimi]) --> B{Rol?}
    B -->|Hemşire / hekim| C[Sistem bildirimi<br/>ne yapar, ne yapmaz, sınırlar]
    B -->|Kalite yöneticisi| K[İzleme paneli]
    B -->|Hasta / yakını| P[Hasta bilgilendirme]

    C --> D[Servis panosu<br/>risk, belirsizlik bandı, NEWS2, veri tazeliği]
    D -->|Yatak 3: risk %86| E[Hasta detayı<br/>Neden bu sonuç? · veri kaynağı ve tazelik]
    D -->|Yatak 12: veri 7,5 sa eski| D2[Skor yok: ölçüm gerekiyor]
    D -->|Yatak 5 / 9| D3[Kapsam dışı: yalnızca NEWS2]
    D -->|Yatak 17: solunum girilmedi| D4[Eksik vital: ölçümü tamamlayın<br/>ölçülürse risk aralıkları]
    D -->|H1-DAH-04 Yatak 22| AB{ABAC: servis ataması,<br/>vardiya, tedavi ilişkisi}
    AB -->|Hekim: nöbetçi| E
    AB -->|Hemşire: atama farklı| BG[Ret + acil erişim<br/>gerekçe zorunlu]
    BG -->|Acil erişim açıldı| E
    BG --> R

    E --> F[Mobil bildirim<br/>kilit ekranında yalnızca baş harfler]
    E --> SY[Verinin yolculuğu<br/>kaynaktan karara soy ağacı]
    SY --> VS[Veri sözlüğü<br/>tanım, birim, kabul aralığı, sorumlu]
    F --> G[Bildirim detayı<br/>ilk 3 neden · bu bir öneridir<br/>yanıt penceresi 30 dk]
    G -->|30 dk yanıt yok| YS[Panoda: yanıtsız · sistem sinyali<br/>kayıtta kişi alanı boş]
    YS --> R
    G --> H{Hemşirenin yanıtı}
    H -->|Aksiyon aldım| I[Aksiyon seçimi zorunlu]
    H -->|Klinik olarak uygun değil| J[Neden + açıklama zorunlu<br/>skor geçersiz kılınır]
    H -->|Veri hatalı| L[Hatalı değer + açıklama<br/>veri gözetmenine iletilir]
    I --> R[(Denetim kaydı)]
    J --> R
    L --> R
    L --> T[Geri bildirim ve itiraz<br/>veri gözetmeni · 2 iş günü]

    R --> K
    K -->|Adillik / PPV / kayma eşiği aşıldı| O[Olay kaydı S1–S3]
    K -->|S1 olayı| S[Güvenli mod<br/>model kapalı, yalnızca NEWS2]
    K -->|Veri akışı 30 dk yok| VA[Tüm ekranlarda uyarı şeridi]
    VA -->|60 dk| S
    K -->|Alarm yükü bütçe üstünde| ES[Eşik yönetimi<br/>etki raporu]
    ES -->|Bütçe içinde| KD[Klinik Direktör onayı]
    ES -->|Bütçe aşılıyor| ESR[Onay kilitli:<br/>bütçe kurulun kısıtı]
    KD --> D
    S --> D

    P --> Q[KVKK m.11 başvurusu<br/>KVKK irtibat kişisi · 30 gün]
    P --> PY[Yazdırma görünümü<br/>servis posteri ve broşür]
    Q --> T
    K --> M[Model kartı · eşik geçmişi]
    K --> VK[Veri kalitesi paneli<br/>sorumluya ata → incelendi]
    VK --> R
    K --> R
```

## Yan akışlar

| Durum | Ekranda ne olur? | İlgili karar |
|---|---|---|
| Rol, yetkisi olmayan ekrana gider | "Erişiminiz yok" sayfası ve kayıt | Bölüm 6, ABAC |
| Güvenli mod açılır | Tüm ekranlarda banner; pano NEWS2'ye göre sıralanır; bildirim NEWS2 ≥ 7 kuralına döner | Bölüm 5 ve 8 |
| Kalite yöneticisi kişi kimliklerini görmek ister | Olay numarası ve gerekçe istenir; bu erişim de kaydedilir | Bölüm 5, kayıt politikası |
| Hemşire başka servisin hastasını açar | ABAC reddi ve sağlanmayan kural; gerekçeli acil erişim açılabilir, kayda yazılır | Bölüm 6, ABAC ve break-glass |
| Bildirim 30 dakikada yanıtlanmaz | Panoda "yanıtsız · sistem sinyali"; kayıtta kişi alanı boş; izleme panelinde servis düzeyi oran | Bölüm 4 (iş sözlüğü), Bölüm 5 |
| Vital akışı 30 / 60 dakika kesilir | 30 dk'da tüm ekranlarda uyarı; 60 dk'da otomatik güvenli mod ve S1 olayı | Bölüm 8, izleme ve olay yönetimi |
| Eşik değiştirilmek istenir | Etki raporu → Klinik Direktör onayı; bütçeyi aşan eşik onaylanamaz | Bölüm 5, RACI faaliyet 1 |
