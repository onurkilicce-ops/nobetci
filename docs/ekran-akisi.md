# Ekran akışı diyagramı

Ana senaryo: gece toplu girilen vital bulgulardan sonra Yatak 3'teki hastanın riski eşiği aşıyor. Sorumlu hemşire bildirimi alıyor, gerekçeyi görüyor, hastayı değerlendiriyor ve yanıtını kaydediyor. Kalite yöneticisi aynı olayı toplu izleme panelinde görüyor.

GitHub, aşağıdaki Mermaid kodunu otomatik olarak diyagram olarak gösterir.

```mermaid
flowchart TD
    A([Giriş: rol seçimi]) --> B{Rol?}
    B -->|Hemşire / hekim| C[YZ bildirimi<br/>ne yapar, ne yapmaz, sınırlar]
    B -->|Kalite yöneticisi| K[İzleme paneli]
    B -->|Hasta / yakını| P[Hasta bilgilendirme]

    C --> D[Servis panosu<br/>risk, belirsizlik bandı, NEWS2, veri tazeliği]
    D -->|Yatak 3: risk %86| E[Hasta detayı<br/>Neden bu sonuç? · veri kaynağı ve tazelik]
    D -->|Yatak 12: veri 7,5 sa eski| D2[Skor yok: ölçüm gerekiyor]
    D -->|Yatak 5 / 9| D3[Kapsam dışı: yalnızca NEWS2]

    E --> F[Mobil bildirim<br/>kilit ekranında yalnızca baş harfler]
    F --> G[Bildirim detayı<br/>ilk 3 neden · bu bir öneridir]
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
    S --> D

    P --> Q[KVKK m.11 başvurusu<br/>KVKK irtibat kişisi · 30 gün]
    Q --> T
    K --> M[Model kartı · eşik geçmişi]
    K --> R
```

## Yan akışlar

| Durum | Ekranda ne olur? | İlgili karar |
|---|---|---|
| Rol, yetkisi olmayan ekrana gider | "Erişiminiz yok" sayfası ve kayıt | Bölüm 6, ABAC |
| Güvenli mod açılır | Tüm ekranlarda banner; pano NEWS2'ye göre sıralanır; bildirim NEWS2 ≥ 7 kuralına döner | Bölüm 5 ve 8 |
| Kalite yöneticisi kişi kimliklerini görmek ister | Olay numarası ve gerekçe istenir; bu erişim de kaydedilir | Bölüm 5, kayıt politikası |
