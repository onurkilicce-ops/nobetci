// Alan tanımları hasta kayıtlarından bağımsızdır.
(function () {
  const M = window.NobetciModel;
  const kaynaklar = {
    "Hemşire gözlemi": "Servis sorumlu hemşiresi",
    "Laboratuvar": "Laboratuvar veri gözetmeni",
    "HBYS": "Klinik veri gözetmeni",
    "Türetilmiş": "Model teknik sorumlusu",
  };
  const alanlar = [];
  function ekle(kaynak, kod, tip, birim, tanim, kural, ad = M.ETIKET[kod]) {
    const kullanim = Object.hasOwn(M.sekil, kod) ? "Skora girer" : "Skora girmez";
    alanlar.push({ kaynak, kod, tip, birim, tanim, kural, ad, kullanim, sorumlu: kaynaklar[kaynak] });
  }

  function vital(kod, birim, tanim) {
    const aralik = M.GECERLI[kod].join("–");
    ekle("Hemşire gözlemi", kod, "Sayı", birim, tanim,
      `Prototipin kabul aralığı ${aralik} ${birim}. Eksik veya aralık dışı değer skora katılmaz ve eksik olarak işaretlenir.`);
  }
  vital("hr", "atım/dk", "Bir dakikadaki kalp atımı sayısı.");
  vital("rr", "soluk/dk", "Bir dakikadaki solunum sayısı.");
  vital("spo2", "%", "Nabız oksimetresinin ölçtüğü oksijen satürasyonu.");
  vital("sbp", "mmHg", "Kalbin kasılması sırasında ölçülen sistolik basınç.");
  vital("ates", "°C", "Ölçüm anındaki vücut sıcaklığı.");
  ekle("Hemşire gözlemi", "avpu", "Kategori", "A / V / P / U", "Uyanıklık ve uyaranlara yanıt düzeyi.",
    "A uyanık, V sese yanıt, P ağrıya yanıt, U yanıtsız anlamına gelir. Eksikse katkı hesaplanmaz.");
  ekle("Hemşire gözlemi", "o2", "Mantıksal", "Var / Yok", "Ölçüm sırasında ek oksijen desteği alınıp alınmadığı.",
    "Var ya da Yok girilmelidir. Boş değer \"girilmedi\" sayılır: skora katılmaz ve NEWS2 hesaplanmaz. Yedi zorunlu alanın tamamlanma hesabına girer.");
  ekle("Hemşire gözlemi", "olcum", "Tarih ve saat", "Yerel saat", "Vital bulgunun ölçüldüğü an.",
    `Güncellik bu zamandan hesaplanır. ${M.BAYAT_SAAT} saatten eski son ölçümle yeni risk skoru üretilmez.`, "Ölçüm zamanı");
  ekle("Hemşire gözlemi", "giris", "Tarih ve saat", "Yerel saat", "Ölçümün sisteme kaydedildiği an.",
    "Giriş gecikmesi, kayıt zamanı ile ölçüm zamanı arasındaki farktır. Geç giriş ölçümü güncel hâle getirmez.", "Kayıt zamanı");
  ekle("HBYS", "yas", "Tam sayı", "yıl", "Hastane bilgi yönetim sistemindeki hasta yaşı.",
    "18 yaş altı hastalara risk skoru üretilmez.");

  const lab = "Son 24 saatteki son sonuç kullanılır. Karantinadaki sonuç skora katılmaz. ";
  const bilgi = "Yalnızca bilgi için gösterilir. Birimi belirsiz sonuç karantinaya alınır.";
  ekle("Laboratuvar", "kreatinin", "Sayı", "µmol/L", "Kandaki kreatinin konsantrasyonu.", lab + "Sonuç yoksa eksik sayılır.");
  ekle("Laboratuvar", "lokosit", "Sayı", "10³/µL", "Birim kan hacmindeki beyaz kan hücresi sayısı.", lab + "Sonuç yoksa eksik sayılır.");
  ekle("Laboratuvar", "laktat", "Sayı", "mmol/L", "Kandaki laktat konsantrasyonu.", lab + "Sonuç yoksa eksik sayılmaz.");
  ekle("Laboratuvar", "potasyum", "Sayı", "mmol/L", "Kandaki potasyum konsantrasyonu.", bilgi, "Potasyum");
  ekle("Laboratuvar", "crp", "Sayı", "mg/L", "Kandaki C-reaktif protein konsantrasyonu.", bilgi, "CRP");

  const trend = "Son değer ile 5–9 saat önceki en yakın uygun kaydın değeri arasındaki farktır. İki değer de geçerli olmalıdır.";
  ekle("Türetilmiş", "rr_trend", "Sayı", "soluk/dk", "Solunum sayısındaki değişim.", trend);
  ekle("Türetilmiş", "sbp_trend", "Sayı", "mmHg", "Sistolik kan basıncındaki değişim.", trend);

  function ekran() {
    return `<h1>İnteraktif veri sözlüğü</h1>
      <p class="muted">Bir alanı açarak tanımını, sorumlusunu ve veri kalitesi kuralını inceleyin.
      Aralıklar prototipin veri kabul sınırlarıdır. Klinik referans aralıklarını göstermez.</p>
      <section class="card">
        <form class="row sozluk-filtre">
          <label>Alan ara<input type="text" name="arama" placeholder="Nabız, hr, µmol/L…" autocomplete="off"></label>
          <label>Veri kaynağı<select name="kaynak"><option value="">Tüm kaynaklar</option>
            ${Object.keys(kaynaklar).map(k => `<option>${k}</option>`).join("")}</select></label>
          <label>Risk modeli<select name="kullanim"><option value="">Tüm alanlar</option><option>Skora girer</option><option>Skora girmez</option></select></label>
          <button type="button" class="btn">Temizle</button>
        </form>
        <p class="small muted" role="status" id="sozluk-sayac"></p>
        <div id="sozluk-liste"></div>
      </section>`;
  }

  function satir(a) {
    return `<details class="sozluk-alan">
      <summary><strong>${a.ad}</strong><code>${a.kod}</code>
        <span>${a.kaynak}</span><span>${a.birim}</span>
        <span class="badge ${a.kullanim === "Skora girer" ? "info" : "neutral"}">${a.kullanim}</span></summary>
      <div><strong>${a.tanim}</strong>
        <p class="small">Veri tipi · ${a.tip} &nbsp; | &nbsp; Sorumlu · ${a.sorumlu} &nbsp; | &nbsp; Hassasiyet · Sağlık kaydı</p>
        ${a.kural}</div>
    </details>`;
  }

  // Teknik kodlarla Türkçe alan adlarını aynı aramada eşleştir.
  const sade = s => s.toLowerCase().replaceAll("ı", "i").normalize("NFD").replace(/\p{M}/gu, "");
  function bagla() {
    const form = document.querySelector(".sozluk-filtre");
    const liste = document.querySelector("#sozluk-liste");
    const sayac = document.querySelector("#sozluk-sayac");
    function goster() {
      const { arama, kaynak, kullanim } = form.elements;
      const ara = sade(arama.value.trim());
      const sonuc = alanlar.filter(a => (!kaynak.value || kaynak.value === a.kaynak)
        && (!kullanim.value || kullanim.value === a.kullanim)
        && sade([a.ad, a.kod, a.tanim, a.birim, a.sorumlu, a.tip].join(" ")).includes(ara));
      sayac.textContent = sonuc.length ? `${sonuc.length} / ${alanlar.length} alan` : "Eşleşen alan yok. Aramayı veya filtreleri değiştirin.";
      liste.innerHTML = sonuc.map(satir).join("");
    }
    form.oninput = goster;
    form.onsubmit = e => e.preventDefault();
    form.querySelector("button").onclick = () => {
      form.reset();
      goster();
      form.elements.arama.focus();
    };
    goster();
  }
  window.Sozluk = { ekran, bagla };
})();
