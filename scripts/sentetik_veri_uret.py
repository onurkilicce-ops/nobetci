"""Nöbetçi prototipi için sentetik veri üretici.

Gerçek hasta verisi KULLANILMAZ. Tüm kişiler, değerler ve tarihler uydurmadır.

Çalıştırma (depo kökünden):
    python3 scripts/sentetik_veri_uret.py

Çıktılar:
    data/sentetik_veri.json  -> insan tarafından okunabilir kopya
    data/sentetik_veri.js    -> tarayıcının file:// ile de okuyabilmesi için
                                window.NOBETCI_DATA = {...} biçiminde

Tasarım kararları (README'de de anlatılıyor):
- Sabit tohum (SEED) ile her çalıştırmada aynı veri üretilir; demo tekrarlanabilir.
- Hastaların bir kısmı "senaryo" hastasıdır: her biri Yönetişim Dosyası'ndaki
  bir kararı göstermek için elle tanımlandı (bayat veri, kapsam dışı hasta,
  birim karantinası, fizyolojik olarak imkânsız değer...).
- Kalan "dolgu" hastalar rastgele ama dengeli üretilir: yaş 18-95 arasında
  geniş dağılımlı, cinsiyet yaklaşık eşit. Sentetik veride de temsil sorunu
  olabileceği için dağılım üretimden sonra yazdırılıp kontrol edilir.
- İzleme paneli verileri (haftalık PPV, kayma, adillik) de sentetiktir ve
  panelin eşik ihlallerini nasıl gösterdiğini sergilemek için seçilmiştir.
"""

import json
import random
from datetime import datetime, timedelta
from pathlib import Path

SEED = 2027
random.seed(SEED)

SIM_SIMDI = datetime(2027, 10, 14, 9, 10)  # simülasyon saati: pilotun 12. haftası
SERVIS = {"kod": "H1-DAH-03", "ad": "Dahiliye 3. Kat", "hastane": "H1 (pilot)"}

ERKEK = ["Mehmet", "Ahmet", "Mustafa", "Hasan", "Emre", "Burak", "Kerem", "Yusuf", "İbrahim", "Can", "Serkan", "Ali"]
KADIN = ["Ayşe", "Fatma", "Zeynep", "Elif", "Hatice", "Emine", "Merve", "Selin", "Derya", "Nur", "Sevgi", "Gül"]
SOYAD = ["Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Aydın", "Öztürk", "Arslan", "Doğan", "Kılıç", "Aslan", "Koç", "Kurt", "Özkan"]

HEMSIRELER = [
    {"id": "HMS-01", "ad": "Hemşire D. Arı", "vardiya": "gündüz"},
    {"id": "HMS-02", "ad": "Hemşire S. Tan", "vardiya": "gündüz"},
    {"id": "HMS-03", "ad": "Hemşire K. Er", "vardiya": "gece"},
]


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M")


_kullanilan = {("Mehmet", "Kaya")}  # elle verilen isim


def isim(cinsiyet):
    # Aynı servis panosunda iki "Fatma Çelik" hasta güvenliği açısından kafa karıştırır;
    # sentetik isimler tekil tutulur.
    while True:
        secim = (random.choice(ERKEK if cinsiyet == "E" else KADIN), random.choice(SOYAD))
        if secim not in _kullanilan:
            _kullanilan.add(secim)
            return secim


def vital(saat_once, rr, spo2, o2, sbp, hr, ates, avpu="A", gecikme_dk=None, rol="hemşire"):
    """saat_once: ölçümün simülasyon saatinden kaç saat önce yapıldığı."""
    olcum = SIM_SIMDI - timedelta(hours=saat_once)
    if gecikme_dk is None:
        gecikme_dk = random.randint(3, 25)
    giris = olcum + timedelta(minutes=gecikme_dk)
    if giris > SIM_SIMDI:
        giris = SIM_SIMDI
    return {
        "olcum": iso(olcum), "giris": iso(giris), "rr": rr, "spo2": spo2, "o2": o2,
        "sbp": sbp, "hr": hr, "ates": ates, "avpu": avpu, "giren": rol,
    }


def gece_toplu(saat_once):
    """Gece ölçümü vardiya sonunda (07:50) toplu girilmiş gibi gecikme hesapla."""
    olcum = SIM_SIMDI - timedelta(hours=saat_once)
    toplu = SIM_SIMDI.replace(hour=7, minute=50)
    return max(5, int((toplu - olcum).total_seconds() // 60))


# Laboratuvar: kanonik birim SI. Dönüşüm katsayıları deterministik.
LAB_KATALOG = {
    "laktat": {"ad": "Laktat", "loinc": "2524-7", "birim": "mmol/L", "donusum": {"mg/dL": 0.111}},
    "kreatinin": {"ad": "Kreatinin", "loinc": "2160-0", "birim": "µmol/L", "donusum": {"mg/dL": 88.4}},
    "lokosit": {"ad": "Lökosit", "loinc": "6690-2", "birim": "10³/µL", "donusum": {}},
    "potasyum": {"ad": "Potasyum", "loinc": "2823-3", "birim": "mmol/L", "donusum": {"mEq/L": 1.0}},
    "crp": {"ad": "CRP", "loinc": "1988-5", "birim": "mg/L", "donusum": {"mg/dL": 10.0}},
}


def lab(test, deger, birim, saat_once, kaynak="H1-LIS"):
    kat = LAB_KATALOG[test]
    olcum = iso(SIM_SIMDI - timedelta(hours=saat_once))
    kayit = {"test": test, "ad": kat["ad"], "loinc": kat["loinc"], "ham_deger": deger, "ham_birim": birim,
             "olcum": olcum, "kaynak": kaynak}
    if birim == kat["birim"]:
        kayit.update(deger=deger, birim=kat["birim"], durum="kabul")
    elif birim in kat["donusum"]:
        kayit.update(deger=round(deger * kat["donusum"][birim], 1), birim=kat["birim"], durum="dönüştürüldü")
    else:
        # Kanonik birime eşlenemeyen sonuç karantinaya alınır, skora girmez (Bölüm 3, metrik 3)
        kayit.update(deger=None, birim=None, durum="karantina")
    return kayit


def hasta(yatak, yas, cinsiyet, neden, vitals, labs, senaryo=None, gebe=False, palyatif=False,
          uyruk="TC", yatis_saat_once=48, ad=None, servis=SERVIS["kod"], hemsire=None):
    if ad is None:
        ad = isim(cinsiyet)
    if hemsire is None:
        hemsire = HEMSIRELER[0]["id"] if yatak <= 8 else HEMSIRELER[1]["id"]
    return {
        "id": f"P{yatak:02d}",
        "takma_id": "hst_" + "".join(random.choice("0123456789abcdef") for _ in range(10)),
        "servis": servis,
        "yatak": yatak, "ad": ad[0], "soyad": ad[1], "yas": yas, "cinsiyet": cinsiyet,
        "uyruk": uyruk, "gebe": gebe, "palyatif": palyatif, "yatis_nedeni": neden,
        "yatis": iso(SIM_SIMDI - timedelta(hours=yatis_saat_once)),
        "hemsire": hemsire,
        "vitals": vitals, "labs": labs, "senaryo": senaryo,
    }


hastalar = []

# --- Senaryo hastaları -------------------------------------------------------
# Yatak 3: belirgin kötüleşme (ana demo senaryosu). Gece ölçümleri toplu girildi.
hastalar.append(hasta(3, 78, "E", "Toplum kökenli pnömoni", [
    vital(23, 18, 95, False, 128, 88, 37.9),
    vital(19, 18, 95, False, 126, 90, 38.1),
    vital(13, 20, 94, False, 118, 96, 38.3),
    vital(7.2, 22, 93, True, 112, 104, 38.4, gecikme_dk=gece_toplu(7.2)),
    vital(4.1, 24, 92, True, 104, 112, 38.6, gecikme_dk=gece_toplu(4.1)),
    vital(1.0, 26, 91, True, 98, 118, 38.6),
], [lab("laktat", 3.4, "mmol/L", 2.5), lab("kreatinin", 142, "µmol/L", 2.5), lab("lokosit", 17.8, "10³/µL", 2.5),
    lab("crp", 186, "mg/L", 2.5)], senaryo="Kötüleşen hasta: ana demo akışı", ad=("Mehmet", "Kaya")))

# Yatak 7: orta ve yükselen risk
hastalar.append(hasta(7, 66, "K", "Kalp yetmezliği alevlenmesi", [
    vital(20, 18, 95, False, 132, 84, 36.8),
    vital(14, 19, 95, False, 126, 88, 36.9),
    vital(8, 20, 94, True, 122, 92, 37.0),
    vital(2, 22, 94, True, 116, 96, 37.1),
], [lab("kreatinin", 1.6, "mg/dL", 6), lab("potasyum", 5.1, "mmol/L", 6), lab("laktat", 2.4, "mmol/L", 6)],
    senaryo="Orta risk, laboratuvar birimi mg/dL'den dönüştürüldü"))

# Yatak 12: bayat veri (son ölçüm 7,5 saat önce) -> skor yerine "ölçüm gerekiyor"
hastalar.append(hasta(12, 71, "E", "KOAH alevlenmesi", [
    vital(19.5, 20, 92, True, 134, 92, 37.2),
    vital(13.5, 21, 92, True, 130, 94, 37.3),
    vital(7.5, 22, 91, True, 128, 98, 37.4, gecikme_dk=gece_toplu(7.5)),
], [lab("laktat", 1.4, "mmol/L", 10), lab("kreatinin", 98, "µmol/L", 10)],
    senaryo="Bayat veri: 6 saatten eski vital, skor gösterilmez"))

# Yatak 5: gebe hasta -> kapsam dışı, yalnızca NEWS2 bilgi amaçlı
hastalar.append(hasta(5, 29, "K", "Hiperemezis gravidarum", [
    vital(9, 18, 98, False, 108, 102, 37.0),
    vital(3, 18, 98, False, 106, 104, 37.1),
], [lab("potasyum", 3.1, "mmol/L", 5)], gebe=True, senaryo="Kapsam dışı: gebe hasta"))

# Yatak 9: 17 yaş -> kapsam dışı
hastalar.append(hasta(9, 17, "E", "Diyabetik ketoasidoz takibi", [
    vital(8, 20, 98, False, 118, 98, 36.9),
    vital(2, 19, 98, False, 120, 96, 36.8),
], [lab("potasyum", 4.2, "mmol/L", 3)], senaryo="Kapsam dışı: 18 yaş altı"))

# Yatak 14: laboratuvar sonucu yok -> belirsizlik bandı geniş
hastalar.append(hasta(14, 58, "K", "Selülit, IV antibiyotik", [
    vital(14, 19, 96, False, 122, 94, 38.0),
    vital(8, 20, 95, False, 118, 98, 38.2),
    vital(2.5, 21, 95, False, 114, 102, 38.4),
], [], yatis_saat_once=16, senaryo="Laboratuvar yok: belirsizlik bandı geniş"))

# Yatak 15: birimi boş gelen potasyum -> karantina
hastalar.append(hasta(15, 63, "E", "Akut böbrek hasarı", [
    vital(10, 18, 96, False, 138, 82, 36.7),
    vital(4, 18, 96, False, 136, 84, 36.8),
], [lab("potasyum", 6.1, "", 3), lab("kreatinin", 2.4, "mg/dL", 3)],
    senaryo="Birimi tanımsız laboratuvar sonucu karantinada"))

# Yatak 16: fizyolojik olarak imkânsız nabız (300) -> değer skora girmez
hastalar.append(hasta(16, 49, "K", "Pankreatit", [
    vital(11, 18, 97, False, 124, 86, 37.1),
    vital(3, 18, 97, False, 122, 300, 37.2),
], [lab("laktat", 1.2, "mmol/L", 4), lab("lokosit", 11.2, "10³/µL", 4)],
    senaryo="İmkânsız değer: nabız 300 /dk, kontrol uyarısı"))

# Yatak 2: 86 yaş, vital bulgular stabil -> riskin bir kısmı yalnızca yaştan
hastalar.append(hasta(2, 86, "K", "İdrar yolu enfeksiyonu", [
    vital(16, 17, 96, False, 136, 78, 37.0),
    vital(10, 17, 96, False, 134, 80, 36.9),
    vital(4, 18, 95, False, 132, 82, 37.0),
], [lab("kreatinin", 104, "µmol/L", 8), lab("lokosit", 10.4, "10³/µL", 8)],
    senaryo="İleri yaş: yaşın katkısı gerekçe panelinde ayrıca görünür"))

# Yatak 11: palyatif bakım kararı -> bildirim kapalı, ekranda nötr gösterim
hastalar.append(hasta(11, 81, "E", "Metastatik akciğer kanseri", [
    vital(9, 24, 90, True, 96, 112, 37.6),
    vital(3, 26, 89, True, 92, 116, 37.8),
], [], palyatif=True, senaryo="Palyatif bakım: bildirim kapalı"))

# Yatak 6: yabancı uyruklu, kısa yatış, stabil
hastalar.append(hasta(6, 34, "E", "Gastroenterit, dehidratasyon", [
    vital(10, 16, 98, False, 118, 92, 37.4),
    vital(4, 16, 99, False, 122, 84, 37.0),
], [lab("potasyum", 3.6, "mmol/L", 6)], uyruk="Diğer", yatis_saat_once=12, senaryo=None))

# --- Dolgu hastalar (stabil, dengeli dağılım) ---------------------------------
# Not: İlk sürümde cinsiyet random.choice ile seçiliyordu ve 16 hastanın 11'i erkek
# çıktı. Senaryo hastaları erkek ağırlıklı olduğu için dolgu hastalarla dengelendi.
for yatak, cinsiyet in zip([1, 4, 8, 10, 13], ["K", "K", "K", "E", "K"]):
    yas = random.choice([random.randint(18, 44), random.randint(45, 64), random.randint(65, 79), random.randint(80, 95)])
    vitals = []
    for saat in [random.uniform(16, 20), random.uniform(9, 12), random.uniform(1.5, 5)]:
        vitals.append(vital(round(saat, 1), random.randint(14, 19), random.randint(95, 99), False,
                            random.randint(112, 145), random.randint(64, 92), round(random.uniform(36.3, 37.6), 1)))
    labs = [lab("kreatinin", random.randint(60, 105), "µmol/L", 8), lab("lokosit", round(random.uniform(5, 10.5), 1), "10³/µL", 8)]
    neden = random.choice(["Pnömoni, iyileşme döneminde", "Kontrolsüz diyabet", "Anemi araştırması",
                           "Hipertansif atak sonrası izlem", "Gastrointestinal kanama sonrası izlem"])
    hastalar.append(hasta(yatak, yas, cinsiyet, neden, vitals, labs))

# --- Sonradan eklenen senaryo hastaları ------------------------------------------
# Rastgele sayı üreticisinin sırası bozulmasın diye bu hastalar dolgu hastalardan
# SONRA eklenir; böylece yukarıdaki hastaların verisi önceki sürümle birebir aynı kalır.

# Yatak 17: son ölçümde solunum sayısı girilmemiş -> "eksik vital normal vital değildir"
# (Bölüm 3, tamlık; metrik 5). Önceki ölçümlerde solunum sayısı yükseliyor; eksik değer
# normal sayılsaydı risk olduğundan düşük görünürdü.
hastalar.append(hasta(17, 68, "E", "Kronik böbrek hastalığı, sıvı yüklenmesi", [
    vital(19, 18, 96, False, 142, 84, 36.9),
    vital(13, 19, 95, False, 136, 90, 37.0),
    vital(7, 22, 94, True, 128, 96, 37.2),
    vital(2, None, 93, True, 122, 102, 37.3),
], [lab("kreatinin", 3.1, "mg/dL", 5), lab("lokosit", 9.8, "10³/µL", 5), lab("potasyum", 5.6, "mmol/L", 5)],
    senaryo="Eksik vital: son ölçümde solunum sayısı girilmemiş", ad=("Kerem", "Yılmaz")))

hastalar.sort(key=lambda h: h["yatak"])

# --- Komşu servisin hastası (ABAC ve acil erişim gösterimi) -----------------------
# Hemşire D. Arı'nın bugünkü servis ataması H1-DAH-03'tür; H1-DAH-04'teki bu hastayla
# tedavi ilişkisi yoktur. Hasta panoda görünmez; açılmak istendiğinde ABAC kuralları
# reddeder ve gerekirse gerekçeli acil erişim (break-glass) açılır (Bölüm 6).
# Dahiliye nöbetçi hekimi ise iki serviste de nöbetçi olduğu için kurallara uygundur.
# Öykü, GB-198 itirazındaki KOAH hastasıyla aynıdır (bazal SpO2 %89-90).
diger_servis_hastalar = [hasta(22, 72, "E", "KOAH alevlenmesi", [
    vital(14, 21, 90, True, 132, 92, 37.1),
    vital(8, 22, 89, True, 128, 96, 37.2),
    vital(2, 22, 89, True, 126, 98, 37.3),
], [lab("laktat", 1.3, "mmol/L", 6), lab("kreatinin", 92, "µmol/L", 6), lab("lokosit", 9.1, "10³/µL", 6)],
    senaryo="Komşu servis hastası: ABAC reddi ve acil erişim", ad=("Hasan", "Aydın"),
    servis="H1-DAH-04", hemsire="HMS-11")]

# --- İzleme paneli verileri ----------------------------------------------------
haftalar = [f"H{i}" for i in range(1, 13)]
izleme = {
    "haftalar": haftalar,
    "ppv": [0.24, 0.25, 0.23, 0.26, 0.25, 0.24, 0.26, 0.25, 0.23, 0.22, 0.21, 0.20],
    "duyarlilik": [0.67, 0.68, 0.66, 0.69, 0.67, 0.66, 0.68, 0.67, 0.66, 0.65, 0.66, 0.66],
    "news2_duyarlilik": [0.58, 0.59, 0.57, 0.60, 0.58, 0.58, 0.59, 0.58, 0.57, 0.57, 0.58, 0.57],
    "alarm_yuku": [  # hemşire başına vardiyada ortalama bildirim
        {"servis": "H1-DAH-03", "deger": 1.6}, {"servis": "H1-DAH-04", "deger": 1.4},
        {"servis": "H1-GCR-02", "deger": 0.9}, {"servis": "H2-DAH-01", "deger": 2.3},
        {"servis": "H2-KRD-01", "deger": 1.8}, {"servis": "H2-GCR-01", "deger": 1.1},
    ],
    "psi": [  # son hafta, özellik bazında Population Stability Index
        {"ozellik": "Solunum sayısı", "deger": 0.04}, {"ozellik": "SpO₂", "deger": 0.06},
        {"ozellik": "Sistolik KB", "deger": 0.03}, {"ozellik": "Nabız", "deger": 0.05},
        {"ozellik": "Ateş", "deger": 0.08}, {"ozellik": "Laktat", "deger": 0.27},
        {"ozellik": "Kreatinin", "deger": 0.07}, {"ozellik": "Yaş", "deger": 0.02},
    ],
    "psi_not": "Laktat kayması 11. haftada başladı; H2'de laboratuvar analizörü değişti (olay S3-0412).",
    "adillik": [  # alt grup duyarlılığı, son 3 ay; genel = 0.66
        {"grup": "Genel", "deger": 0.66, "n": 412},
        {"grup": "Yaş 18–44", "deger": 0.58, "n": 38},
        {"grup": "Yaş 45–64", "deger": 0.67, "n": 96},
        {"grup": "Yaş 65–79", "deger": 0.68, "n": 141},
        {"grup": "Yaş 80+", "deger": 0.65, "n": 137},
        {"grup": "Kadın", "deger": 0.65, "n": 198},
        {"grup": "Erkek", "deger": 0.67, "n": 214},
        {"grup": "H1", "deger": 0.67, "n": 225},
        {"grup": "H2", "deger": 0.64, "n": 187},
        {"grup": "Gece yatışı", "deger": 0.62, "n": 104},
        {"grup": "Yabancı uyruk", "deger": 0.60, "n": 21},
    ],
    "kalibrasyon": [  # (tahmin edilen ortalama, gözlenen oran) ondalık dilimler
        [0.01, 0.01], [0.02, 0.02], [0.03, 0.03], [0.05, 0.04], [0.07, 0.07],
        [0.10, 0.11], [0.14, 0.13], [0.20, 0.21], [0.29, 0.31], [0.46, 0.41],
    ],
    "veri_kalitesi": [
        {"metrik": "Vital giriş gecikmesi (gece, medyan)", "deger": "74 dk", "esik": "≤ 60 dk", "durum": "ihlal", "sorumlu": "Servis sorumlu hemşiresi"},
        {"metrik": "Bayat skor oranı", "deger": "%6", "esik": "≤ %15", "durum": "uygun", "sorumlu": "Model teknik sorumlusu"},
        {"metrik": "Laboratuvar birim uyumu", "deger": "1 kayıt karantinada", "esik": "0 kayıt", "durum": "ihlal", "sorumlu": "Laboratuvar veri gözetmeni"},
        {"metrik": "Birim kodu eşleme oranı", "deger": "%100", "esik": "%100", "durum": "uygun", "sorumlu": "MDM veri gözetmeni"},
        {"metrik": "Zorunlu vital tamamlanma", "deger": "%97", "esik": "≥ %95", "durum": "uygun", "sorumlu": "Hemşirelik hizmetleri müdürü"},
        {"metrik": "Fizyolojik geçerlilik", "deger": "%0,3", "esik": "≤ %0,5", "durum": "uygun", "sorumlu": "Klinik veri gözetmeni"},
        {"metrik": "MPI mükerrer kayıt", "deger": "%0,04", "esik": "≤ %0,1", "durum": "uygun", "sorumlu": "MDM veri gözetmeni"},
        {"metrik": "Etiket gecikmesi (YB transferi)", "deger": "1 sa 20 dk", "esik": "≤ 2 sa", "durum": "uygun", "sorumlu": "Bilgi İşlem"},
    ],
    # 30 dakikalık yanıt penceresi (iş sözlüğü: "Uyarı yanıtı"). Servis düzeyinde toplu;
    # kişi bazında rapor yoktur (Bölüm 5, kayıtların kullanımı). En düşük oran, alarm
    # bütçesini aşan H2-DAH-01'dedir: yanıtsızlık bireysel değil sistem sinyalidir.
    "yanit_penceresi": [
        {"servis": "H1-DAH-03", "oran": 0.91, "medyan_dk": 12}, {"servis": "H1-DAH-04", "oran": 0.88, "medyan_dk": 14},
        {"servis": "H1-GCR-02", "oran": 0.94, "medyan_dk": 9}, {"servis": "H2-DAH-01", "oran": 0.72, "medyan_dk": 24},
        {"servis": "H2-KRD-01", "oran": 0.84, "medyan_dk": 17}, {"servis": "H2-GCR-01", "oran": 0.90, "medyan_dk": 11},
    ],
    "gecersiz_kilma": [
        {"neden": "Klinik tablo biliniyor, plan var", "adet": 41},
        {"neden": "Kronik bulgu (ör. KOAH'ta düşük SpO₂)", "adet": 27},
        {"neden": "Veri hatalı", "adet": 9},
        {"neden": "Diğer", "adet": 6},
    ],
    "olaylar": [
        {"id": "S2-0418", "duzey": "S2", "baslik": "18–44 yaş grubunda duyarlılık genelden 8 puan düşük", "durum": "Açık · kurul gündeminde", "sahip": "Model teknik sorumlusu"},
        {"id": "S3-0412", "duzey": "S3", "baslik": "H2 laktat değerlerinde kayma (PSI 0,27)", "durum": "İnceleniyor", "sahip": "Laboratuvar veri gözetmeni"},
        {"id": "S3-0409", "duzey": "S3", "baslik": "DAH-03 gece vital giriş gecikmesi eşik üstünde", "durum": "Eylem planı: yatak başı tablet", "sahip": "Servis sorumlu hemşiresi"},
    ],
    "esik_gecmisi": [
        {"tarih": "2027-07-22", "surum": "v1.0", "degisiklik": "İlk eşik: %30 (alarm bütçesi 2/vardiya)", "onay": "Klinik Direktör, kurul 07/2027"},
        {"tarih": "2027-09-02", "surum": "v1.0", "degisiklik": "Bildirim tekrar süresi 2 sa → 4 sa", "onay": "Klinik Direktör, kurul 09/2027"},
    ],
    # Eşik etki tablosu: model teknik sorumlusunun etki raporu için doğrulama
    # kümesinde hesapladığı varsayılan değerler (Bölüm 5, "Teknik derinlik" çatışması).
    # Elle seçilmiş sentetik değerlerdir. %30 satırı izleme panelindeki son hafta ve
    # H1-DAH-03 alarm yüküyle tutarlıdır. Alt grup farkı = en düşük alt grup duyarlılığı
    # ile genel duyarlılık arasındaki fark (puan); 18–44 yaş grubu genç ve yaş katkısı
    # olmadığı için yüksek eşiklerde daha çok kaçırılır.
    "esik_etki": [
        {"esik": e, "bildirim": b, "ppv": p, "duyarlilik": d, "news2_duyarlilik": n, "alt_grup_fark": f}
        for e, b, p, d, n, f in [
            (0.15, 3.9, 0.12, 0.84, 0.76, 5), (0.20, 2.9, 0.15, 0.78, 0.69, 6),
            (0.25, 2.1, 0.18, 0.72, 0.63, 7), (0.30, 1.6, 0.20, 0.66, 0.57, 8),
            (0.35, 1.2, 0.23, 0.60, 0.51, 9), (0.40, 0.9, 0.26, 0.54, 0.45, 10),
            (0.45, 0.75, 0.28, 0.48, 0.40, 11), (0.50, 0.6, 0.31, 0.43, 0.35, 12),
            (0.55, 0.5, 0.33, 0.38, 0.31, 13), (0.60, 0.4, 0.36, 0.33, 0.27, 14),
        ]
    ],
}

veri = {
    "uretim": {"tohum": SEED, "simulasyon_saati": iso(SIM_SIMDI), "uyari": "Tüm veriler sentetiktir; gerçek kişilere ait değildir."},
    "servis": SERVIS, "hemsireler": HEMSIRELER, "lab_katalog": LAB_KATALOG,
    "hastalar": hastalar, "diger_servis_hastalar": diger_servis_hastalar, "izleme": izleme,
}

kok = Path(__file__).resolve().parent.parent / "data"
kok.mkdir(exist_ok=True)
(kok / "sentetik_veri.json").write_text(json.dumps(veri, ensure_ascii=False, indent=2), encoding="utf-8")
(kok / "sentetik_veri.js").write_text(
    "// Otomatik üretildi: scripts/sentetik_veri_uret.py. Elle düzenlemeyin.\n"
    "window.NOBETCI_DATA = " + json.dumps(veri, ensure_ascii=False) + ";\n", encoding="utf-8")

# Temsil kontrolü: sentetik veride de dağılım sorunu olabilir.
yaslar = sorted(h["yas"] for h in hastalar)
print(f"{len(hastalar)} hasta üretildi. Yaş aralığı {yaslar[0]}-{yaslar[-1]}, "
      f"kadın {sum(h['cinsiyet'] == 'K' for h in hastalar)}, erkek {sum(h['cinsiyet'] == 'E' for h in hastalar)}.")
