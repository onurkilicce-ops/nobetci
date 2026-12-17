/*
 * Nöbetçi — prototip uygulaması (tek sayfa, hash yönlendirmeli).
 * Ekranlar: giriş · servis panosu · hasta detayı · mobil bildirim · geri bildirim/itiraz ·
 *           yönetici izleme paneli · hasta bilgilendirme · model kartı · denetim kaydı
 * Her ekranın hangi yönetişim kararına yanıt verdiği docs/yonetisim-ekran-eslemesi.md dosyasındadır.
 */
(function () {
  const D = window.NOBETCI_DATA, M = window.NobetciModel, S = window.Store, Ch = window.Charts;
  const SIM = D.uretim.simulasyon_saati;
  const esc = Ch.esc;
  const $ = sel => document.querySelector(sel);

  // ---------- Biçim yardımcıları ----------
  const saat = iso => iso ? iso.slice(11, 16) : "—";
  const tarihSaat = iso => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)} ${iso.slice(11, 16)}` : "—";
  function sure(dk) {
    dk = Math.round(dk);
    if (dk < 60) return `${dk} dk`;
    const s = Math.floor(dk / 60), d = dk % 60;
    return d ? `${s} sa ${d} dk` : `${s} sa`;
  }
  const yuzde = v => "%" + Math.round(v * 100); // Türkçe yazım: %86
  // Birimli değer: yüzde işareti Türkçede sayının önüne gelir (%91), diğer birimler arkaya (26 /dk).
  const birimli = (deger, birim) => birim === "%" ? "%" + deger : `${deger} ${birim}`.trim();
  const basHarf = h => `${h.ad[0]}. ${h.soyad[0]}.`;
  const hastaBul = id => D.hastalar.concat(D.diger_servis_hastalar || []).find(h => h.id === id);

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }

  function modal(html, baglan) {
    const root = $("#modal-root");
    root.innerHTML = `<div class="modal-back"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
    const kapat = () => { root.innerHTML = ""; };
    root.querySelectorAll("[data-kapat]").forEach(b => b.addEventListener("click", kapat));
    if (baglan) baglan(root.querySelector(".modal"), kapat);
    return kapat;
  }

  // Esc, penceredeki "Vazgeç" düğmesiyle aynı işi yapar. Sistem bildiriminde böyle bir
  // düğme yoktur; bu yüzden bildirim okunup onaylanmadan Esc ile geçilemez.
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const vazgec = $("#modal-root button[data-kapat]");
    if (vazgec) vazgec.click();
  });

  // ---------- Skorlar (güvenli mod dahil) ----------
  function skorlar() {
    return D.hastalar.map(h => ({ h, s: M.skorla(h, SIM) }));
  }
  function siraAnahtari({ s }) {
    if (s.durum === "skor" && s.seviye === "yuksek") return 0 + (1 - s.risk);
    if (s.durum === "bayat") return 1.5;
    // Eksik vital normal vital değildir: ölçümü tamamlanmamış hasta, düşük riskli
    // hastaların arasında kaybolmaz; "ölçüm gerekiyor" satırlarının hemen altında durur.
    if (s.durum === "skor" && s.eksikVital.length) return 1.6 + (1 - s.risk) / 10;
    if (s.durum === "skor" && s.seviye === "orta") return 2 + (1 - s.risk);
    if (s.durum === "skor") return 3 + (1 - s.risk);
    if (s.durum === "palyatif") return 5;
    return 6;
  }
  // Güvenli modda sıralama NEWS2'ye göredir. Eksik ölçüm yüzünden NEWS2'si hesaplanamayan
  // hasta en düşük değerle sıralanıp listenin sonuna düşmez: NEWS2 ≥ 7 olan hastaların hemen altında,
  // ölçüm isteyen satır olarak durur (Bölüm 3: eksik vital normal vital değildir).
  function guvenliSiraAnahtari({ s }) {
    if (s.durum === "palyatif") return 50;
    if (s.durum === "kapsam-disi") return 40 + (20 - (s.news2?.toplam ?? 0)) / 100;
    if (s.news2?.eksikParametre) return 20 - 7 + 0.5;
    if (s.news2?.toplam != null) return 20 - s.news2.toplam;
    return 30;
  }
  // ---------- Yanıt penceresi (iş sözlüğü: "Uyarı yanıtı", 30 dk) ----------
  // Yanıtsızlık suç değil sistem sinyalidir: servis düzeyinde sayılır, kişiye atfedilmez.
  const YANIT_PENCERESI_DK = 30;
  const dkArasi = (a, b) => (new Date(b) - new Date(a)) / 60000;
  function yanitDurumu(h) {
    const st = S.get(), b = st.bildirimler[h.id];
    if (!b) return null;
    const bitis = new Date(new Date(b.zaman).getTime() + YANIT_PENCERESI_DK * 60000);
    const bitisSaat = `${String(bitis.getHours()).padStart(2, "0")}:${String(bitis.getMinutes()).padStart(2, "0")}`;
    const yanit = st.yanitlar[h.id];
    if (yanit) return { durum: "yanitlandi", pencereDisi: !!yanit.pencereDisi, bitisSaat };
    const gecen = st.yanitsizDemo ? YANIT_PENCERESI_DK + 5 : dkArasi(b.zaman, SIM);
    if (gecen > YANIT_PENCERESI_DK) return { durum: "yanitsiz", gecen, bitisSaat };
    return { durum: "bekliyor", kalan: YANIT_PENCERESI_DK - gecen, bitisSaat };
  }

  function news2Metni(n) {
    return n?.eksikParametre ? "eksik" : n?.toplam ?? "—";
  }

  function seviyeRozeti(s, yanit, h) {
    if (S.get().guvenliMod && s.durum === "skor") {
      const n = s.news2?.toplam;
      if (n == null) return `<span class="badge neutral">Ölçümü tamamlayın</span>`;
      if (n >= 7) return `<span class="badge high"><span class="ico">▲</span>NEWS2 acil yanıt</span>`;
      if (n >= 5) return `<span class="badge mid"><span class="ico">◆</span>NEWS2 değerlendirme</span>`;
      return `<span class="badge neutral">Model devre dışı</span>`;
    }
    switch (s.durum) {
      case "skor":
        if (s.seviye === "yuksek") {
          const yd = h ? yanitDurumu(h) : null;
          if (yd && yd.durum === "bekliyor") return `<span class="badge high"><span class="ico">▲</span>Yüksek · yanıt bekleniyor (${Math.round(yd.kalan)} dk)</span>`;
          if (yd && yd.durum === "yanitsiz") return `<span class="badge high"><span class="ico">▲</span>Yüksek · yanıtsız ${Math.round(yd.gecen)} dk</span><div class="small muted">sistem sinyali · kişiye atfedilmez</div>`;
          if (yd && yd.durum === "yanitlandi" && yd.pencereDisi) return `<span class="badge high"><span class="ico">▲</span>Yüksek · yanıtlandı (30 dk sonrası)</span>`;
          if (yanit && /^Klinik olarak uygun değil/.test(yanit.secim)) return `<span class="badge neutral"><span class="ico">▲</span>Yüksek · hemşire geçersiz kıldı</span>`;
          if (yanit && yanit.secim === "Veri hatalı") return `<span class="badge high"><span class="ico">▲</span>Yüksek · veri hatalı bildirildi</span>`;
          return `<span class="badge high"><span class="ico">▲</span>Yüksek${yanit ? " · yanıtlandı" : " · bildirim gönderildi"}</span>`;
        }
        if (s.eksikVital.some(e => e.neden === "geçersiz değer")) return `<span class="badge neutral"><span class="ico">⚠</span>Vital değeri kontrol edin</span>`;
        if (s.eksikVital.length) return `<span class="badge neutral"><span class="ico">◌</span>Eksik vital · ölçümü tamamlayın</span>`;
        if (s.seviye === "orta") return `<span class="badge mid"><span class="ico">◆</span>İzle</span>`;
        return `<span class="badge low"><span class="ico">●</span>Düşük</span>`;
      case "bayat": return `<span class="badge neutral"><span class="ico">⏱</span>Ölçüm gerekiyor</span>`;
      case "kapsam-disi": return `<span class="badge info">Kapsam dışı · yalnızca NEWS2</span>`;
      case "palyatif": return `<span class="badge neutral">Palyatif plan · uyarı kapalı</span>`;
      default: return `<span class="badge neutral">Veri yok</span>`;
    }
  }
  function riskCubugu(s) {
    const renk = s.seviye === "yuksek" ? "var(--critical)" : s.eksikVital.length || s.seviye === "orta" ? "var(--warning)" : "var(--good)";
    const L = v => Math.min(100, v * 100);
    return `<div class="riskcell" title="Tahmin ${yuzde(s.risk)}, belirsizlik aralığı ${yuzde(s.bant[0])}–${yuzde(s.bant[1])}">
      <span class="riskpct" style="color:${renk}">${yuzde(s.risk)}</span>
      <div class="riskbar" aria-hidden="true">
        <div class="band" style="left:${L(s.bant[0])}%;width:${L(s.bant[1]) - L(s.bant[0])}%;background:${renk}"></div>
        <div class="thr" style="left:${M.ESIK_BILDIRIM * 100}%"></div>
        <div class="dot" style="left:${L(s.risk)}%;background:${renk}"></div>
      </div>
      <span class="small muted num">${yuzde(s.bant[0])}–${yuzde(s.bant[1])}</span>
    </div>`;
  }

  // ---------- Üst çubuk ve bannerlar ----------
  const NAV = [
    ["pano", "Servis panosu"], ["izleme", "İzleme"], ["veri-kalitesi", "Veri kalitesi"],
    ["esik", "Eşik yönetimi"], ["itiraz", "Geri bildirim"],
    ["veri-sozlugu", "Veri sözlüğü"],
    ["kayitlar", "Denetim kaydı"], ["model-karti", "Model kartı"], ["hasta-bilgi", "Hasta bilgisi"],
  ];
  const SAYFA_ADI = { ...Object.fromEntries(NAV), hasta: "Hasta detayı", bildirim: "Mobil bildirim" };
  const ANA_BASLIK = document.title;
  function ustCubuk(rota) {
    // Sekme başlığında hasta adı ya da yatak yazmaz; yalnızca ekran adı görünür.
    document.title = SAYFA_ADI[rota] ? `${SAYFA_ADI[rota]} · Nöbetçi` : ANA_BASLIK;
    const st = S.get();
    const rol = st.rol ? S.ROLLER[st.rol] : null;
    const linkler = rol ? NAV.filter(([r]) => rol.rotalar.includes(r)).map(([r, ad]) => {
      const aktif = rota === r || (r === "pano" && (rota === "hasta" || rota === "bildirim"));
      return `<a href="#/${r}" ${aktif ? `class="active" aria-current="${rota === r ? "page" : "true"}"` : ""}>${ad}</a>`;
    }).join("") : "";
    $("#topbar").innerHTML = `
      <a class="brand" href="#/"><span class="brand-mark">N</span>Nöbetçi</a>
      <span class="sistem-badge" title="Sistem öneri sunar. Karar klinik ekibindir.">Algoritmik karar desteği · karar ekibindir</span>
      <nav aria-label="Ana menü">${linkler}</nav>
      <div class="meta">
        <span title="Prototipte saat sabittir; tüm süreler bu ana göre hesaplanır.">Simülasyon: ${tarihSaat(SIM)}</span>
        ${rol ? `<button class="role-pill" id="rol-degistir" title="Rolü değiştir">${esc(rol.ad)} ▾</button>` : ""}
      </div>`;
    const b = $("#rol-degistir");
    if (b) b.addEventListener("click", () => { S.set({ rol: null }); location.hash = "#/"; });

    let ban = "";
    if (st.guvenliMod && st.rol && st.rol !== "hasta") ban += `<div class="banner safe" role="status">⚠ Güvenli mod: Model devre dışı — yalnızca NEWS2 gösteriliyor. Bildirimler NEWS2 ≥ 7 kuralıyla gönderilir. Neden: ${esc(st.guvenliModNedeni || "—")}</div>`;
    if (st.kesinti && st.rol && st.rol !== "hasta") ban += `<div class="banner flow" role="alert">⚠ Veri akışı gecikmeli: ${esc(st.kesinti.kaynak)} ${st.kesinti.dk} dakikadır veri göndermiyor. Ekrandaki skorlar son gelen veriye göredir; ${st.kesinti.dk >= 60 ? "sistem güvenli moda geçti." : "60 dakikada sistem kendiliğinden güvenli moda geçer."}</div>`;
    ban += `<div class="banner synthetic">Tüm hasta verileri sentetiktir · Skor eğitilmiş bir model değil, açıkça yazılmış kurallarla üretilir (${esc(M.MODEL_SURUM)}).</div>`;
    $("#banners").innerHTML = ban;
  }

  // ---------- Sistem bildirimi (ilk kullanımda) ----------
  function sistemBildirimi(rol, devam) {
    modal(`
      <h2>Nöbetçi'yi kullanmadan önce</h2>
      <p>Nöbetçi, servis hastalarında <strong>önümüzdeki 12 saatte kötüleşme olasılığını</strong> tahmin eden bir karar destek prototipidir. Hesaplama sabit kurallarla yapılır.</p>
      <div class="grid g2" style="margin:.8rem 0">
        <div class="callout info"><strong>Ne yapar?</strong><br>Hangi hastaya önce bakılması gerektiğini önerir, nedenini ve verinin ne kadar güncel olduğunu gösterir.</div>
        <div class="callout neutral"><strong>Ne yapmaz?</strong><br>Tanı koymaz, tedavi önermez, hiçbir işlemi kendiliğinden başlatmaz. Karar her zaman sizindir.</div>
      </div>
      <p class="small"><strong>Sınırları:</strong> 18 yaş altı, gebe ve palyatif bakım hastaları için risk hesaplamaz. 6 saatten eski veriyle skor üretmez. Nabız oksimetresinin koyu tende SpO₂'yi yüksek gösterebildiği bilinir; SpO₂ tek başına uyarı tetiklemez. Ayrıntılar model kartındadır.</p>
      <p class="small"><strong>Kayıtlar:</strong> Uyarılara verdiğiniz yanıtlar sistemin iyileştirilmesi ve hasta güvenliği için kaydedilir. Bu kayıtlar <strong>bireysel performans değerlendirmesinde kullanılmaz</strong>.</p>
      <div class="row" style="justify-content:flex-end;margin-top:1rem">
        <a class="btn ghost" href="#/model-karti" data-kapat>Model kartını oku</a>
        <button class="btn primary" id="anladim">Anladım, devam et</button>
      </div>`, (el, kapat) => {
      el.querySelector("#anladim").addEventListener("click", () => {
        const g = S.get().ydBildirimiGoruldu; g[rol] = true; S.set({ ydBildirimiGoruldu: g });
        S.logla("Sistem bildirimi onaylandı", `${S.ROLLER[rol].ad} rolü sistem bildirimini okudu`);
        kapat(); devam();
      });
    });
  }

  // =====================================================================
  // EKRAN 0 — Giriş / rol seçimi
  // =====================================================================
  function giris() {
    return `
      <div class="page-head"><div>
        <h1>Nöbetçi'ye hoş geldiniz</h1>
        <p class="muted">Klinik kötüleşme erken uyarı sistemi · Yıldız Sağlık Grubu · pilot: H1 ve H2 hastaneleri</p>
      </div></div>
      <div class="callout info" style="margin-bottom:1rem">Bu prototipte gerçek kimlik doğrulama yoktur. Rol seçimi, erişim kurallarının (ABAC) her role neyi gösterdiğini sergilemek içindir.</div>
      <div class="roles">
        ${Object.entries(S.ROLLER).map(([k, r]) => `
          <button class="role-card" data-rol="${k}">
            <div class="t">${esc(r.ad)}</div>
            <div class="small muted">${esc(r.kim)}</div>
            <div class="small" style="margin-top:.5rem">${{
              hemsire: "Servis panosu, hasta gerekçesi, mobil bildirim ve yanıt",
              hekim: "Panoyu ve gerekçe ayrıntısını görür; bildirim almaz",
              kalite: "Toplu izleme paneli, olaylar, denetim kaydı; hasta adı görmez",
              hasta: "Sistemin ne olduğu, hangi verinin kullanıldığı, başvuru hakkı",
            }[k]}</div>
          </button>`).join("")}
      </div>
      <div class="card" style="margin-top:1rem">
        <h2>Önerilen demo akışı (8 dakikalık sunum için)</h2>
        <ol class="small" style="margin:0;padding-left:1.1rem">
          <li><strong>Hemşire</strong> olarak girin, sistem bildirimini okuyun → servis panosunda Yatak 3 en üstte.</li>
          <li>Yatak 3'ü açın → "Neden bu sonuç?" panelini, verinin tazeliğini ve gece toplu giriş uyarısını gösterin.</li>
          <li>Mobil bildirim görünümüne geçin → kilit ekranında yalnızca baş harfler; yanıtı gerekçeyle kaydedin.</li>
          <li>Panoda Yatak 12 (bayat veri), Yatak 17 (eksik vital), Yatak 5 (kapsam dışı) ve Yatak 16 (imkânsız değer) satırlarını gösterin.</li>
          <li>Panodaki "H1-DAH-04 · Yatak 22" düğmesiyle başka servisin hastasını açmayı deneyin → ABAC reddi ve gerekçeli acil erişim.</li>
          <li><strong>Kalite yöneticisi</strong> olarak girin → adillik ihlali, laktat kayması, veri akışı kesintisi ve güvenli mod; <em>Eşik yönetimi</em>nde etki raporu ve Klinik Direktör onayı.</li>
          <li><strong>Hasta / yakını</strong> ekranında aydınlatma ve başvuru akışını gösterin.</li>
        </ol>
        <div class="row" style="margin-top:.6rem"><button class="btn" id="sifirla">Demo verisini sıfırla</button></div>
      </div>`;
  }
  function girisBagla() {
    document.querySelectorAll("[data-rol]").forEach(b => b.addEventListener("click", () => {
      const rol = b.dataset.rol;
      S.set({ rol });
      S.logla("Oturum", `${S.ROLLER[rol].ad} rolüyle giriş`);
      const hedef = { hemsire: "pano", hekim: "pano", kalite: "izleme", hasta: "hasta-bilgi" }[rol];
      location.hash = "#/" + hedef;
    }));
    $("#sifirla").addEventListener("click", () => { S.sifirla(); esikSecim = null; esikGerekce = ""; bireyselAcik = false; telefonAdimi = "kilit"; toast("Demo verisi sıfırlandı."); yonlendir(); });
  }

  // =====================================================================
  // EKRAN 1 — Servis panosu (hemşire istasyonu)
  // =====================================================================
  function pano() {
    const st = S.get();
    const liste = skorlar().sort((a, b) => st.guvenliMod
      ? guvenliSiraAnahtari(a) - guvenliSiraAnahtari(b)
      : siraAnahtari(a) - siraAnahtari(b));
    const say = f => liste.filter(f).length;
    const yuksek = say(x => x.s.durum === "skor" && x.s.seviye === "yuksek");
    const bayat = say(x => x.s.durum === "bayat");
    const orta = say(x => x.s.durum === "skor" && x.s.seviye === "orta");
    const kapsam = say(x => x.s.durum === "kapsam-disi" || x.s.durum === "palyatif");
    const butce = 2;

    const satirlar = liste.map(({ h, s }) => {
      const yanit = st.yanitlar[h.id];
      const sinif = st.guvenliMod ? "" : s.durum === "bayat" ? "row-stale" : s.seviye === "yuksek" ? "row-high" : s.seviye === "orta" ? "row-mid" : "";
      let riskHucre;
      if (st.guvenliMod) riskHucre = `<span class="muted small">Model devre dışı</span>`;
      else if (s.durum === "skor") riskHucre = riskCubugu(s);
      else if (s.durum === "bayat") riskHucre = `<span class="small"><strong>Skor yok:</strong> son vital ${sure(s.tazelikDk)} önce. Ölçüm yapın.</span>`;
      else if (s.durum === "kapsam-disi") riskHucre = `<span class="small muted">${esc(s.kapsamNedeni)}: model bu grup için geçerli değil</span>`;
      else if (s.durum === "palyatif") riskHucre = `<span class="small muted">Bakım planına göre izlenir</span>`;
      else riskHucre = "—";

      const gecmis = M.gecmis(h, SIM).map(g => g.risk).filter(v => v != null);
      const tazelikUyari = s.girisGecikmesiDk > 240 ? `<div class="small" style="color:var(--warning)">⚠ toplu giriş: ${sure(s.girisGecikmesiDk)} gecikme</div>` : "";
      const sorun = s.sorunlar && s.sorunlar.length ? `<div class="small" style="color:var(--critical)">⚠ ${s.sorunlar.length} veri sorunu</div>` : "";
      const girilmeyen = (s.eksikVital || []).filter(e => e.neden === "girilmedi");
      const eksikNot = girilmeyen.length ? `<div class="small" style="color:var(--warning)">◌ girilmedi: ${esc(girilmeyen.map(e => M.ETIKET[e.alan]).join(", "))}</div>` : "";
      const n2 = s.news2?.eksikParametre ? `<strong style="color:var(--warning)">eksik</strong>`
        : s.news2 ? `<strong class="num">${s.news2.toplam}</strong>${s.durum === "bayat" ? '<span class="small muted"> (eski)</span>' : ""}${s.news2.toplam >= 5 && s.durum !== "palyatif" ? `<div class="small" style="color:var(--warning)">≥ 5: protokol gereği değerlendirme</div>` : ""}` : "—";
      return `<tr class="clickable ${sinif}" data-hasta="${h.id}" tabindex="0">
        <td><strong>${h.yatak}</strong></td>
        <td><div><strong>${esc(h.ad)} ${esc(h.soyad)}</strong></div><div class="small muted">${h.yas} · ${h.cinsiyet === "K" ? "Kadın" : "Erkek"} · ${esc(h.yatis_nedeni)}</div></td>
        <td>${riskHucre}</td>
        <td>${n2}</td>
        <td>${!st.guvenliMod && s.durum === "skor" ? Ch.kivilcim(gecmis, M.ESIK_BILDIRIM) : ""}</td>
        <td><div class="num">${s.tazelikDk != null ? sure(s.tazelikDk) + " önce" : "—"}</div>${tazelikUyari}${eksikNot}${sorun}</td>
        <td>${seviyeRozeti(s, yanit, h)}</td>
      </tr>`;
    }).join("");

    return `
      <div class="page-head">
        <div><h1>${esc(D.servis.ad)} <span class="muted" style="font-weight:400">· ${esc(D.servis.kod)}</span></h1>
        <p class="muted">${esc(D.servis.hastane)} · ${D.hastalar.length} yatan hasta · sıralama: önce bakılması gerekenler</p></div>
        <div class="card" style="padding:.6rem .9rem">
          <div class="small muted">Bu vardiyada size giden bildirim</div>
          <div><strong class="num" style="font-size:1.3rem">${st.vardiyaBildirim}</strong> <span class="muted">/ bütçe ${butce}</span></div>
          <div class="small muted">Alarm bütçesi: Yönetişim Dosyası Bölüm 1</div>
        </div>
      </div>
      <div class="grid g4" style="margin-bottom:1rem">
        ${st.guvenliMod ? `<div class="card kpi"><div class="label">▲ NEWS2 ≥ 7</div><div class="value" style="color:var(--critical)">${say(x => x.s.durum === "skor" && x.s.news2 && x.s.news2.toplam >= 7)}</div><div class="sub">güvenli mod bildirim kuralı</div></div>` : `<div class="card kpi"><div class="label">▲ Yüksek risk</div><div class="value" style="color:var(--critical)">${yuksek}</div><div class="sub">eşik ${yuzde(M.ESIK_BILDIRIM)} · bildirim gider</div></div>`}
        <div class="card kpi"><div class="label">⏱ Ölçüm gerekiyor</div><div class="value">${bayat}</div><div class="sub">son vital ${M.BAYAT_SAAT} saatten eski</div></div>
        <div class="card kpi"><div class="label">◆ İzle</div><div class="value" style="color:var(--warning)">${st.guvenliMod ? "—" : orta}</div><div class="sub">${yuzde(M.ESIK_IZLE)}–${yuzde(M.ESIK_BILDIRIM)} · bildirim gitmez</div></div>
        <div class="card kpi"><div class="label">Kapsam dışı / palyatif</div><div class="value">${kapsam}</div><div class="sub">yalnızca NEWS2 ve bakım planı</div></div>
      </div>
      <div class="card" style="padding:0">
        <div class="table-wrap"><table>
          <thead><tr><th>Yatak</th><th>Hasta</th><th>12 saatlik risk ve belirsizlik</th><th>NEWS2</th><th>24 sa eğilim</th><th>Veri tazeliği</th><th>Durum</th></tr></thead>
          <tbody>${satirlar}</tbody>
        </table></div>
      </div>
      <p class="small muted" style="margin-top:.6rem">${st.guvenliMod ? "Güvenli mod: sıralama NEWS2'ye göredir. " : ""}Risk çubuğundaki dikey çizgi bildirim eşiğidir; açık renkli bant belirsizlik aralığıdır (eksik veri arttıkça genişler). Bir satıra tıklayınca gerekçe açılır.</p>
      ${(D.diger_servis_hastalar || []).length ? `<div class="card" style="margin-top:1rem">
        <h2>Başka servisten hasta aç</h2>
        <p class="small muted">Komşu servisteki bir hastaya bakmanız istendiyse (mola devri, acil çağrı). Erişim rolünüze değil, servis atamanıza, vardiyanıza ve tedavi ilişkinize göre kontrol edilir (ABAC, Bölüm 6). Panoda yalnızca yatak ve baş harfler görünür.</p>
        <div class="row">${D.diger_servis_hastalar.map(h => `<a class="btn" href="#/hasta/${h.id}">${esc(h.servis)} · Yatak ${h.yatak} · ${esc(basHarf(h))}</a>`).join("")}</div>
      </div>` : ""}`;
  }
  function panoBagla() {
    document.querySelectorAll("[data-hasta]").forEach(tr => {
      const git = () => location.hash = "#/hasta/" + tr.dataset.hasta;
      tr.addEventListener("click", git);
      tr.addEventListener("keydown", e => { if (e.key === "Enter") git(); });
    });
  }

  // =====================================================================
  // EKRAN 2 — Hasta detayı: "Neden bu sonuç?", veri kaynağı ve tazelik
  // =====================================================================
  function gerekceCumlesi(k) {
    const v = k.deger;
    switch (k.anahtar) {
      case "rr": return `Solunum sayısı ${v}/dk (beklenen 12–20)`;
      case "spo2": return `SpO₂ %${v} (beklenen ≥ %96)`;
      case "o2": return `Oksijen desteği alıyor`;
      case "sbp": return `Sistolik tansiyon ${v} mmHg (beklenen 111–219)`;
      case "hr": return `Nabız ${v}/dk (beklenen 51–90)`;
      case "ates": return `Ateş ${v} °C`;
      case "avpu": return `Bilinç değerlendirmesi: ${v}`;
      case "laktat": return `Laktat ${v} mmol/L (beklenen < 2)`;
      case "kreatinin": return `Kreatinin ${v} µmol/L`;
      case "lokosit": return `Lökosit ${v} ×10³/µL`;
      case "yas": return `Yaş ${v} (ileri yaş riski tek başına artırır)`;
      case "rr_trend": return `Solunum sayısı son 6 saatte ${v}/dk değişti`;
      case "sbp_trend": return `Sistolik tansiyon son 6 saatte ${v} mmHg değişti`;
      default: return `${k.etiket}: ${v} ${k.birim}`;
    }
  }

  function hastaEkrani(id) {
    const h = hastaBul(id);
    if (!h) return `<div class="card"><h1>Hasta bulunamadı</h1><a href="#/pano">Panoya dön</a></div>`;
    const st = S.get(), rol = st.rol;
    const s = M.skorla(h, SIM);
    const yanit = st.yanitlar[h.id];
    const gecmis = M.gecmis(h, SIM);

    // Sol: risk kartı
    let riskKart;
    if (st.guvenliMod && s.durum === "skor") {
      riskKart = `<div class="card"><h2>Risk</h2><div class="callout warn">Güvenli mod açık: model devre dışı. ${s.news2?.eksikParametre ? "Ölçüm eksik olduğu için NEWS2 kullanılamıyor." : "Klinik değerlendirme için NEWS2 kullanın."}</div></div>`;
    } else if (s.durum === "skor") {
      const onda = Math.round(s.risk * 10);
      riskKart = `<div class="card">
        <div class="row" style="justify-content:space-between"><h2>12 saat içinde kötüleşme riski</h2>${seviyeRozeti(s, yanit, h)}</div>
        <div class="row" style="align-items:baseline;gap:1rem">
          <span class="bignum" style="color:${s.seviye === "yuksek" ? "var(--critical)" : s.eksikVital.length || s.seviye === "orta" ? "var(--warning)" : "var(--good)"}">${yuzde(s.risk)}</span>
          <span class="muted">belirsizlik aralığı <strong class="num">${yuzde(s.bant[0])}–${yuzde(s.bant[1])}</strong></span>
        </div>
        ${s.eksikVital.length ? '<p class="callout warn">Kısmi risk hesabı yalnızca mevcut girdileri kullanır. Eksik veya geçersiz ölçümleri kontrol edin.</p>' : `<p class="small" style="margin-top:.5rem">Bu bir olasılıktır, tanı değildir: bu bulgulara sahip her 10 hastadan yaklaşık <strong>${onda || "1'den az"}</strong> ${onda ? "tanesinde" : ""} 12 saat içinde yoğun bakım transferi, hızlı yanıt çağrısı ya da servis içi ölüm beklenir.</p>`}
        <p class="small"><strong>Belirsizlik: ${s.belirsizlik}.</strong> ${s.eksik.length ? "Eksik bilgi: " + esc(s.eksik.join(", ")) + ". Aralık bu yüzden geniş." : "Temel veriler tam ve güncel."}</p>
        <p class="small muted">Model: ${esc(s.modelSurum)} · bildirim eşiği ${yuzde(M.ESIK_BILDIRIM)}</p>
      </div>`;
    } else if (s.durum === "bayat") {
      riskKart = `<div class="card"><h2>Risk hesaplanmadı</h2>
        <div class="callout warn"><strong>Son vital ölçümü ${sure(s.tazelikDk)} önce.</strong> ${M.BAYAT_SAAT} saatten eski veriyle risk gösterilmez, çünkü eksik veri normal veri değildir. Lütfen vital bulguları ölçün; skor girişten sonra en geç 15 dakika içinde yenilenir.</div>
        <p class="small muted" style="margin-top:.5rem">Son bilinen NEWS2 (eski): ${news2Metni(s.news2)}</p></div>`;
    } else if (s.durum === "kapsam-disi") {
      riskKart = `<div class="card"><h2>Kapsam dışı hasta</h2>
        <div class="callout info"><strong>${esc(s.kapsamNedeni)}.</strong> Model bu grupla eğitilmedi ve doğrulanmadı; bu nedenle risk tahmini gösterilmez. Hastanın olağan NEWS2 protokolü geçerlidir.</div></div>`;
    } else if (s.durum === "palyatif") {
      riskKart = `<div class="card"><h2>Palyatif bakım planı</h2>
        <div class="callout neutral">Bu hastada palyatif bakım kararı var. Erken uyarı bildirimleri kapalıdır; izlem, bakım planına göre yapılır. Bu kural etiket tanımından da gelir (Bölüm 7).</div></div>`;
    }

    // NEWS2 kartı
    const n2 = s.news2;
    const news2Kart = n2?.eksikParametre ? `<div class="card">
      <h2>NEWS2 hesaplanmadı</h2>
      <div class="callout warn">Eksik veya geçersiz alanlar: ${esc(n2.eksikler.map(k => M.ETIKET[k]).join(", "))}. Ölçümleri kontrol edip tamamlayın.</div>
    </div>` : n2 ? `<div class="card">
      <div class="row" style="justify-content:space-between"><h2>NEWS2</h2><span class="badge neutral">kural tabanlı · doğrulanmış skor</span></div>
      ${s.durum === "bayat" ? `<div class="callout warn small">Bu değer ${sure(s.tazelikDk)} önceki ölçüme ait; güncel durumu göstermez. Önce ölçüm yapın.</div>` : ""}
      <div class="row" style="align-items:baseline;gap:.6rem"><span class="bignum">${n2.toplam}</span>
        <span class="muted small">${n2.klinikYanit === "acil" ? "≥ 7: acil klinik yanıt" : n2.klinikYanit === "acil-değerlendirme" ? "5–6 ya da tekli 3: acil değerlendirme" : n2.klinikYanit === "düşük" ? "1–4: düşük" : "0: rutin izlem"}</span></div>
      <p class="small muted">Nöbetçi NEWS2'nin yerine değil, yanında çalışır. Güvenli modda yalnızca NEWS2 gösterilir.</p></div>` : "";

    // Neden bu sonuç?
    let neden = "";
    if (s.durum === "skor" && !st.guvenliMod) {
      const artiran = s.katkilar.filter(k => k.katki > 0);
      const notr = s.katkilar.filter(k => k.katki === 0);
      const max = Math.max(...artiran.map(k => k.katki), 0.1);
      neden = `<div class="card">
        <h2>Neden bu sonuç?</h2>
        <p class="small muted">Model toplamsaldır: her bulgunun katkısı kesin olarak hesaplanır ve toplanarak skoru verir. Aşağıdaki katkılar yaklaşık değil, birebirdir.</p>
        <h3>${artiran.length ? `Riski en çok artıran ${Math.min(3, artiran.length)} bulgu` : "Riski belirgin artıran bulgu yok"}</h3>
        ${artiran.length ? `<ol class="reason-list">${artiran.slice(0, 3).map(k => `<li>${esc(gerekceCumlesi(k))}</li>`).join("")}</ol>` : ""}
        <div class="contrib">${artiran.map(k => `
          <span>${esc(k.etiket)}</span>
          <div><div class="bar" style="width:${(k.katki / max) * 100}%" title="logit katkısı +${k.katki.toFixed(1)}"></div></div>
          <span class="val">+${k.katki.toFixed(1)}</span>`).join("")}
        </div>
        ${notr.length ? `<p class="small muted" style="margin-top:.6rem">Riski artırmayan bulgular: ${esc(notr.map(k => k.etiket).join(", "))}.</p>` : ""}
        <details class="tableview"><summary>Skor nasıl hesaplandı?</summary>
          <p class="small">logit = ${M.TABAN} (taban) ${artiran.map(k => "+ " + k.katki.toFixed(1)).join(" ")} = ${(M.TABAN + artiran.reduce((a, k) => a + k.katki, 0)).toFixed(2)} → risk = 1 / (1 + e<sup>−logit</sup>) = ${yuzde(s.risk)}</p>
        </details>
      </div>`;
    }

    // Veri kaynağı ve tazelik
    const kaynakSatirlari = [];
    if (s.sonVital) {
      const v = s.sonVital;
      [["Solunum", v.rr, "/dk"], ["SpO₂", v.spo2, "%"], ["Oksijen", v.o2 == null ? null : v.o2 ? "Var" : "Yok", ""], ["Sistolik KB", v.sbp, "mmHg"], ["Nabız", v.hr, "/dk"], ["Ateş", v.ates, "°C"], ["AVPU", v.avpu, ""]].forEach(([ad, deger, birim]) => {
        const sorunlu = s.sorunlar.find(x => ({ Solunum: "rr", "SpO₂": "spo2", "Sistolik KB": "sbp", Nabız: "hr", Ateş: "ates" })[ad] === x.alan);
        const degerHucre = deger == null ? '<span class="badge mid">◌ girilmedi</span>' : `${esc(birimli(deger, birim))}${sorunlu ? ' <span class="badge high">skora alınmadı</span>' : ""}`;
        kaynakSatirlari.push(`<tr><td>${ad}</td><td class="num">${degerHucre}</td><td>Hemşire bilgi sistemi</td><td class="num">${saat(v.olcum)}</td><td class="num">${saat(v.giris)}</td><td class="num">${sure(s.girisGecikmesiDk)}${s.girisGecikmesiDk > 240 ? " ⚠" : ""}</td></tr>`);
      });
    }
    h.labs.forEach(l => {
      kaynakSatirlari.push(`<tr><td>${esc(l.ad)}</td><td class="num">${l.durum === "karantina" ? `${esc(l.ham_deger)} <span class="badge high">karantina</span>` : `${esc(l.deger)} ${esc(l.birim)}`}${l.durum === "dönüştürüldü" ? `<div class="small muted">dönüştürüldü: ${esc(l.ham_deger)} ${esc(l.ham_birim)}</div>` : ""}${["laktat", "kreatinin", "lokosit"].includes(l.test) ? "" : '<div class="small muted">yalnızca bilgi; modelde kullanılmıyor</div>'}</td><td>Laboratuvar (${esc(l.kaynak)})</td><td class="num">${saat(l.olcum)}</td><td class="num">—</td><td class="num">${sure((new Date(SIM) - new Date(l.olcum)) / 60000)} önce</td></tr>`);
    });
    const kaynakKart = `<div class="card">
      <h2>Veri kaynağı ve tazelik</h2>
      ${s.girisGecikmesiDk > 240 ? `<div class="callout warn" style="margin-bottom:.6rem">Son vital ölçümü: saat ${saat(s.sonVital.olcum)} · sisteme giriş: saat ${saat(s.sonVital.giris)} (vardiya sonu toplu giriş). Skor ölçüm zamanına göre hesaplanır.</div>` : ""}
      ${s.sorunlar.map(x => `<div class="callout crit" style="margin-bottom:.5rem">${esc(x.mesaj)}</div>`).join("")}
      <div class="table-wrap"><table><thead><tr><th>Bulgu</th><th>Değer</th><th>Kaynak</th><th>Ölçüm</th><th>Giriş</th><th>Gecikme / yaş</th></tr></thead><tbody>${kaynakSatirlari.join("")}</tbody></table></div>
      <p class="small muted" style="margin-top:.5rem">Kullanılmayan kaynaklar: hemşire serbest metin notları, yoğun bakım monitör verisi, sigorta türü, ölçüm sıklığı (Bölüm 2 ve 7).</p>
    </div>`;

    // Eksik vitalin olası etkisi (toplamsal model sayesinde kesin hesap)
    const etkiler = !st.guvenliMod ? M.eksikEtkisi(s) : [];
    const eksikKart = etkiler.length ? `<div class="card">
      <h2>Eksik değer normal değer değildir</h2>
      <p class="small">Aşağıdaki ${etkiler.length > 1 ? "değerler" : "değer"} skora girmedi. Ekrandaki tahmin yalnızca ölçülen değerlerden hesaplanır; eksik değerin olası en kötü katkısı belirsizlik aralığının üst sınırına eklenir ve hasta panoda öne alınır. Değer ölçülünce risk şu aralıklardan birine düşer:</p>
      ${etkiler.map(e => `<h3>${esc(e.etiket)} <span class="badge ${e.neden === "girilmedi" ? "mid" : "high"}">${esc(e.neden)}</span></h3>
        <div class="table-wrap"><table><thead><tr><th>Ölçülürse</th><th>Risk</th><th>Sonuç</th></tr></thead><tbody>
        ${e.senaryolar.map(x => `<tr><td>${esc(x.aralik)}</td><td class="num">${yuzde(x.risk)}</td><td class="small">${x.risk >= M.ESIK_BILDIRIM ? '<span class="badge high">▲ bildirim eşiği aşılır</span>' : x.risk >= M.ESIK_IZLE ? '<span class="badge mid">◆ izle</span>' : '<span class="badge low">● düşük</span>'}</td></tr>`).join("")}
        </tbody></table></div>`).join("")}
      ${etkiler.some(e => e.senaryolar.some(x => x.risk >= M.ESIK_BILDIRIM)) ? `<div class="callout warn small" style="margin-top:.6rem"><strong>Ölçüm yapın:</strong> eksik değer olası en kötü aralıktaysa risk bildirim eşiğini aşıyor. Ekrandaki düşük skor bu yüzden güvence değildir.</div>` : ""}
      <p class="small muted" style="margin-top:.4rem">Bu tablo bir tahmin değil, toplamsal modelin aritmetiğidir: diğer bulgular sabitken yalnızca eksik değerin katkısı değişir.</p>
    </div>` : "";

    // Eğilim grafiği
    const egilim = s.durum === "skor" && !st.guvenliMod ? `<div class="card">
      <h2>Son 24 saatte risk</h2>
      ${Ch.cizgi({ etiketler: gecmis.map(g => saat(g.zaman)), seriler: [{ ad: "Risk", degerler: gecmis.map(g => g.risk), renk: Ch.C.s1 }], yMax: 1, referanslar: [{ y: M.ESIK_BILDIRIM, etiket: "bildirim eşiği " + yuzde(M.ESIK_BILDIRIM) }], yukseklik: 200 })}
      ${Ch.tablo(["Ölçüm", "Risk", "NEWS2"], gecmis.map(g => [saat(g.zaman), g.risk == null ? "—" : yuzde(g.risk), g.news2 ?? "—"]))}
    </div>` : "";

    // Eylemler
    const eksikNews2 = st.guvenliMod && s.news2?.eksikParametre;
    const yd = eksikNews2 ? null : yanitDurumu(h);
    const pencereKutusu = !yd || yd.durum === "yanitlandi" ? "" : yd.durum === "bekliyor"
      ? `<div class="callout warn small">Bildirim gönderildi. Yanıt penceresi <strong>${YANIT_PENCERESI_DK} dk</strong> (son saat ${yd.bitisSaat}, ${Math.round(yd.kalan)} dk kaldı). "Dikkate alındı" bilgisi okundu bilgisi değil, aşağıdaki klinik değerlendirme kaydıdır.</div>`
      : `<div class="callout crit small">Bildirim ${YANIT_PENCERESI_DK} dakikada yanıtlanmadı. Bu bir <strong>sistem sinyalidir</strong>: servis düzeyindeki yanıt oranına eklenir, kişiye atfedilmez. Hastayı değerlendirip yanıtınızı yine kaydedebilirsiniz.</div>`;
    const yanitKutusu = pencereKutusu + (yanit ? `<div class="callout info">Son yanıt (${saat(yanit.zaman)}${yanit.pencereDisi ? ", 30 dk sonrası" : ""}): <strong>${esc(yanit.secim)}</strong>${yanit.gerekce ? " — " + esc(yanit.gerekce) : ""}</div>` : "");
    const eylemler = (rol === "hemsire" || rol === "hekim") ? `<div class="card">
      <h2>İnsan kararı</h2>
      <p class="small muted">Skoru her zaman reddedebilir ya da geçersiz kılabilirsiniz. Sistem hiçbir işlemi kendiliğinden başlatmaz.</p>
      ${yanitKutusu}
      <div class="row" style="margin-top:.5rem">
        ${!eksikNews2 && rol === "hemsire" && s.durum === "skor" && s.seviye === "yuksek" ? `<a class="btn" href="#/bildirim/${h.id}">📱 Mobil bildirim görünümü</a>` : ""}
        ${!eksikNews2 && s.durum === "skor" ? `<button class="btn primary" id="yanit-ver">Yanıt ver / geçersiz kıl</button>` : ""}
        <button class="btn" id="veri-hatali">Veri hatalı bildir</button>
      </div>
    </div>` : "";

    const erisim = erisimKontrol(h);
    const acilBanner = !erisim.kurallaUygun && erisim.acil ? `<div class="callout crit" style="margin-bottom:1rem"><strong>⚠ Acil erişimle görüntülüyorsunuz</strong> (${esc(erisim.acil.log)} · ${esc(erisim.acil.neden)}). Bu hastayla kayıtlı bir tedavi ilişkiniz yok. Bu görüntüleme ve sonraki her işlem kayda yazılır; ertesi gün KVKK irtibat kişisine raporlanır. Erişim vardiya sonunda kapanır.</div>` : "";
    const servisNotu = h.servis !== D.servis.kod ? ` · <strong>${esc(h.servis)}</strong>` : "";
    return `
      <div class="page-head"><div>
        <a href="#/pano" class="small">← Servis panosu</a>
        <h1>Yatak ${h.yatak} · ${esc(h.ad)} ${esc(h.soyad)}</h1>
        <p class="muted">${h.yas} yaş · ${h.cinsiyet === "K" ? "Kadın" : "Erkek"} · ${esc(h.yatis_nedeni)}${servisNotu} · yatış ${tarihSaat(h.yatis)} · takma kimlik <kbd>${esc(h.takma_id)}</kbd></p>
      </div><button class="btn primary" id="soy-ac" aria-expanded="false" aria-controls="yolculuk">Verinin Yolculuğu</button></div>
      ${acilBanner}
      <section id="yolculuk" class="card" hidden></section>
      <div class="split">
        <div class="stack">${riskKart}${news2Kart}${eylemler}</div>
        <div class="stack">${eksikKart}${neden}${egilim}${kaynakKart}</div>
      </div>`;
  }
  // Hasta detayının erişim kontrolünü paylaşır. Kaynaklar aynı simülasyon anına aittir.
  function yolculuk(h, s) {
    const st = S.get(), v = s.sonVital;
    const labs = h.labs.filter(l => l.olcum <= SIM);
    const bildirim = st.bildirimler[h.id], yanit = st.yanitlar[h.id], yd = yanitDurumu(h);
    const kayitlar = st.kayitlar.filter(k => k.hasta === h.takma_id && k.servis === h.servis);
    const aktif = !st.guvenliMod && s.durum === "skor";
    const neden = st.guvenliMod ? "Güvenli mod açık" : ({
      "veri-yok": "Ölçüm yok", bayat: `Ölçüm ${M.BAYAT_SAAT} saatten eski`,
      "kapsam-disi": s.kapsamNedeni, palyatif: "Palyatif bakım",
    })[s.durum];
    const sorunlar = s.sorunlar.map(x => x.mesaj);
    if (v) {
      for (const k of M.TEMEL_VITALLER) {
        if (v[k] == null) sorunlar.push(M.ETIKET[k] + " girilmedi.");
      }
    } else sorunlar.push("Vital bulgu kaydı yok.");
    const asamalar = [];
    function ekle(ad, ozet, sorumlu, aciklama, satirlar = []) {
      asamalar.push({ ad, ozet, sorumlu, aciklama, satirlar });
    }
    ekle("Hastane bilgi sistemi", "HBYS", "Klinik veri gözetmeni",
      "Yaş ve bakım bilgileri model kapsamını belirler. Yaş ayrıca risk hesabına girer.",
      [`Yaş · ${h.yas}`, `Servis · ${h.servis}`, `Yatış · ${tarihSaat(h.yatis)}`,
       `Gebelik · ${h.gebe ? "Evet" : "Hayır"} / Palyatif bakım · ${h.palyatif ? "Evet" : "Hayır"}`]);
    ekle("Laboratuvar", `${labs.length} sonuç`, "Laboratuvar veri gözetmeni",
      "Kaynak sistemden gelen ham değerler aşağıda gösterilir. Son 24 saatteki laktat, kreatinin ve lökosit sonuçları skor için değerlendirilir.",
      labs.map(l => `${l.ad} · ${l.ham_deger} ${l.ham_birim || "(birim yok)"} · ${l.kaynak} · ${tarihSaat(l.olcum)}`));
    const birimler = { rr: "soluk/dk", spo2: "%", sbp: "mmHg", hr: "atım/dk", ates: "°C" };
    ekle("Hemşire girişi", v ? saat(v.olcum) : "Kayıt yok", "Servis hemşiresi",
      v ? `Ölçüm ${tarihSaat(v.olcum)} · Sisteme giriş ${tarihSaat(v.giris)}. Güncellik ölçüm anından hesaplanır.` : "Ölçüm bulunamadı.",
      v ? M.TEMEL_VITALLER.map(k => {
        const deger = k === "o2" ? (v[k] ? "Var" : "Yok") : birimli(v[k], birimler[k] || "");
        return `${M.ETIKET[k]} · ${v[k] == null ? "Girilmedi" : deger}`;
      }) : []);
    ekle("Veri kalite kontrolü", sorunlar.length ? `${sorunlar.length} bulgu` : "Kaynak kontrolü", "Klinik veri gözetmeni",
      "Temel alanlar ve modelin bildirdiği veri sorunları kontrol edilir. Eksik değerler normal kabul edilmez.",
      [v ? `Son ölçüm ${sure(s.tazelikDk)} önce` : "", ...sorunlar, ...s.eksik.map(x => "Skorda eksik · " + x)].filter(Boolean));
    ekle("Veri standardizasyonu", `${labs.filter(l => l.durum === "dönüştürüldü").length} dönüşüm`, "Laboratuvar veri gözetmeni",
      "Laboratuvar kayıtlarındaki birim eşlemeleri gösterilir. Karantinadaki sonuçlar skora girmez.",
      labs.map(l => `${l.ad} · ${l.ham_deger} ${l.ham_birim || "(birim yok)"} → ${l.durum === "karantina" ? "Karantina" : l.deger + " " + l.birim + " · " + l.durum}`));
    ekle("Risk hesaplama", aktif ? `${s.katkilar.length} girdi` : "Devre dışı", "Model teknik sorumlusu",
      aktif ? `${s.modelSurum} · Prototip, ${M.TABAN} taban değerine katkıları ekleyip toplamı lojistik fonksiyonla olasılığa çevirir. Katkılar yüzde puanı değildir.` : neden,
      aktif ? s.katkilar.map(k => `${k.etiket} · ${k.deger} ${k.birim} · katkı ${k.katki.toFixed(2)} · ${k.kaynak.sistem} ${tarihSaat(k.kaynak.olcum)}`) : []);
    ekle("Risk skoru", aktif ? yuzde(s.risk) : "Skor yok", "Model teknik sorumlusu",
      aktif ? `12 saatlik risk ${yuzde(s.risk)} · Belirsizlik aralığı ${yuzde(s.bant[0])}–${yuzde(s.bant[1])}. Güncel bildirim eşiği ${yuzde(M.ESIK_BILDIRIM)}.` : neden);
    ekle("Hemşire bildirimi", bildirim ? "Gönderildi" : "Kayıt yok", "Bildirim sistemi",
      bildirim ? `${tarihSaat(bildirim.zaman)} · Alıcı ${bildirim.kime} · Yanıt süresi ${YANIT_PENCERESI_DK} dakika.` :
      "Bu vardiyada gönderilmiş bildirim kaydı yok. Eşik karşılaştırması tek başına gönderim kanıtı değildir.");
    ekle("İnsan kararı", yanit ? "Kaydedildi" : yd?.durum === "yanitsiz" ? "Süre aşıldı" : bildirim ? "Yanıt bekleniyor" : "Kayıt yok",
      "Hemşire veya hekim", yanit ? `${tarihSaat(yanit.zaman)} · ${yanit.secim} · ${yanit.gerekce}` : "Bu hasta için henüz bir değerlendirme kaydedilmedi.");
    ekle("Denetim kaydı", `${kayitlar.length} işlem`, "Kalite yöneticisi",
      "Bu hastanın takma kimliği ve servisiyle eşleşen olaylar gösterilir.",
      kayitlar.map(k => `${tarihSaat(k.zaman)} · ${k.tur} · ${k.rol} · ${k.id}`));

    const dugme = (a, i) => `<button type="button" data-adim="${i}" aria-controls="adim-detay" aria-pressed="false">
      <strong>${esc(a.ad)}</strong><span>${esc(a.ozet)}</span></button>`;
    const kutu = $("#yolculuk");
    kutu.innerHTML = `<h2>Verinin yolculuğu · Yatak ${esc(h.yatak)}</h2>
      <p class="small muted">Kaynağı veya işlem adımını seçin. Skor güncel hesaplamayı, bildirim ve kararlar kayıtlı olayları gösterir.</p>
      <div class="grid g2"><div class="soy-akis">
        <div class="soy-kaynak">${asamalar.slice(0, 3).map(dugme).join("")}</div>
        ${asamalar.slice(3).map((a, i) => dugme(a, i + 3)).join("")}
      </div><div id="adim-detay" aria-live="polite"></div></div>`;
    const sec = b => {
      const a = asamalar[b.dataset.adim];
      kutu.querySelectorAll("[data-adim]").forEach(x => x.setAttribute("aria-pressed", String(b === x)));
      $("#adim-detay").innerHTML = `<h2>${esc(a.ad)}</h2><p class="small muted">Sorumlu · ${esc(a.sorumlu)}</p>
        <p>${esc(a.aciklama)}</p>${a.satirlar.map(x => `<div class="small">${esc(x)}</div>`).join("")}
        <p><a href="#/veri-sozlugu">Veri sözlüğünü aç →</a></p>`;
    };
    kutu.querySelectorAll("[data-adim]").forEach(b => b.onclick = () => {
      sec(b);
      const detay = $("#adim-detay");
      detay.scrollTop = 0;
      if (window.matchMedia("(max-width: 900px)").matches) detay.scrollIntoView({ block: "nearest" });
    });
    sec(kutu.querySelector('[data-adim="3"]'));
  }

  function hastaBagla(id) {
    const h = hastaBul(id);
    if (!h) return;
    const acil = !erisimKontrol(h).kurallaUygun;
    S.logla(acil ? "Hasta detayı görüntülendi (acil erişim)" : "Hasta detayı görüntülendi", `${h.servis !== D.servis.kod ? h.servis + " " : ""}Yatak ${h.yatak} gerekçe paneli açıldı`, { hasta: h.takma_id, servis: h.servis });
    $("#soy-ac").onclick = () => {
      const kutu = $("#yolculuk");
      if (kutu.hidden) {
        S.logla("Veri soy ağacı görüntülendi", "Verinin Yolculuğu açıldı", { hasta: h.takma_id, servis: h.servis });
        yolculuk(h, M.skorla(h, SIM));
      }
      kutu.hidden = !kutu.hidden;
      $("#soy-ac").setAttribute("aria-expanded", String(!kutu.hidden));
    };
    const y = $("#yanit-ver");
    if (y) y.addEventListener("click", () => modal(`<h2>Yatak ${h.yatak} · uyarı yanıtı</h2><div id="yanit-alani"></div>`, (el, kapat) => {
      yanitFormu(el.querySelector("#yanit-alani"), h, () => { kapat(); yonlendir(); });
    }));
    const v = $("#veri-hatali");
    if (v) v.addEventListener("click", () => modal(`<h2>Yatak ${h.yatak} · veri hatalı bildir</h2><div id="yanit-alani"></div>`, (el, kapat) => {
      yanitFormu(el.querySelector("#yanit-alani"), h, () => { kapat(); yonlendir(); }, "veri");
    }));
  }

  // ---------- Ortak yanıt formu (insan onayı ve geçersiz kılma) ----------
  function yanitFormu(alan, h, bitti, baslangic, vazgec) {
    const s = M.skorla(h, SIM);
    alan.innerHTML = `
      <p class="small muted">Yanıtınız bu uyarının değerlendirildiğini kaydeder. Gerekçe, sistemin öğrenmesi ve hatalı verinin düzeltilmesi içindir.</p>
      <label class="choice"><input type="radio" name="secim" value="aksiyon" ${baslangic ? "" : "checked"}><span><strong>Değerlendirdim, aksiyon aldım</strong><br><span class="small muted">Ne yaptığınızı seçin</span></span></label>
      <div data-alt="aksiyon" style="margin:0 0 .5rem 1.6rem">
        ${["Vital bulgular tekrarlandı", "Hekim bilgilendirildi", "Hızlı yanıt ekibi çağrıldı", "Tedavi / izlem planı değişti"].map(a => `<label class="small" style="display:block"><input type="checkbox" name="aksiyon" value="${a}"> ${a}</label>`).join("")}
      </div>
      <label class="choice"><input type="radio" name="secim" value="uygun-degil"><span><strong>Değerlendirdim, klinik olarak uygun değil</strong><br><span class="small muted">Skoru geçersiz kılar; gerekçe zorunlu</span></span></label>
      <div data-alt="uygun-degil" style="margin:0 0 .5rem 1.6rem;display:none">
        <select name="neden"><option value="">Neden seçin…</option><option>Klinik tablo biliniyor, plan var</option><option>Kronik bulgu (ör. KOAH'ta düşük SpO₂)</option><option>Diğer</option></select>
        <textarea name="aciklama1" placeholder="Kısa açıklama (en az 10 karakter)"></textarea>
      </div>
      <label class="choice"><input type="radio" name="secim" value="veri" ${baslangic === "veri" ? "checked" : ""}><span><strong>Veri hatalı</strong><br><span class="small muted">Klinik veri gözetmenine iletilir (yanıt süresi 2 iş günü)</span></span></label>
      <div data-alt="veri" style="margin:0 0 .5rem 1.6rem;display:none">
        <select name="alan"><option value="">Hangi değer?</option>${(s.sonVital ? ["Solunum sayısı", "SpO₂", "Sistolik KB", "Nabız", "Ateş", "AVPU"] : []).concat(h.labs.map(l => l.ad)).map(a => `<option>${a}</option>`).join("")}</select>
        <textarea name="aciklama2" placeholder="Doğrusu nedir, nasıl fark ettiniz? (en az 10 karakter)"></textarea>
      </div>
      <div class="err" id="hata"></div>
      <p class="small muted" style="margin-top:.6rem">🔒 Bu yanıt hasta güvenliği ve sistem iyileştirme için kaydedilir; <strong>bireysel performans değerlendirmesinde kullanılmaz</strong>. Raporlar servis düzeyinde toplu hazırlanır.</p>
      <div class="row" style="justify-content:flex-end"><button class="btn" data-kapat>Vazgeç</button><button class="btn primary" id="kaydet">Yanıtı kaydet</button></div>`;
    const guncelle = () => {
      const secim = alan.querySelector("input[name=secim]:checked").value;
      alan.querySelectorAll("[data-alt]").forEach(d => d.style.display = d.dataset.alt === secim ? "block" : "none");
    };
    alan.querySelectorAll("input[name=secim]").forEach(r => r.addEventListener("change", guncelle));
    guncelle();
    alan.querySelectorAll("[data-kapat]").forEach(b => b.addEventListener("click", () => { if (vazgec) vazgec(); else $("#modal-root").innerHTML = ""; }));
    alan.querySelector("#kaydet").addEventListener("click", () => {
      const secim = alan.querySelector("input[name=secim]:checked").value;
      const hata = alan.querySelector("#hata");
      let kayit;
      if (secim === "aksiyon") {
        const a = [...alan.querySelectorAll("input[name=aksiyon]:checked")].map(x => x.value);
        if (!a.length) { hata.textContent = "En az bir aksiyon seçin."; return; }
        kayit = { secim: "Değerlendirdim, aksiyon aldım", gerekce: a.join(", ") };
      } else if (secim === "uygun-degil") {
        const n = alan.querySelector("[name=neden]").value, t = alan.querySelector("[name=aciklama1]").value.trim();
        if (!n || t.length < 10) { hata.textContent = "Geçersiz kılmak için neden seçin ve en az 10 karakterlik açıklama yazın."; return; }
        kayit = { secim: "Klinik olarak uygun değil (geçersiz kılındı)", gerekce: `${n}: ${t}` };
      } else {
        const f = alan.querySelector("[name=alan]").value, t = alan.querySelector("[name=aciklama2]").value.trim();
        if (!f || t.length < 10) { hata.textContent = "Hatalı değeri seçin ve en az 10 karakterlik açıklama yazın."; return; }
        kayit = { secim: "Veri hatalı", gerekce: `${f}: ${t}` };
        const st = S.get();
        st.itirazlar.unshift({ id: "GB-" + (210 + st.itirazlar.length), tur: "Veri hatalı", kaynak: S.ROLLER[st.rol].ad, servis: D.servis.kod, hasta: "Yatak " + h.yatak, aciklama: kayit.gerekce, kime: "Klinik veri gözetmeni", durum: "Açık", sla: "2 iş günü", zaman: SIM });
        S.kaydet();
      }
      kayit.zaman = SIM;
      const ydOnce = yanitDurumu(h);
      kayit.pencereDisi = !!(ydOnce && ydOnce.durum === "yanitsiz");
      const st = S.get(); st.yanitlar[h.id] = kayit; S.kaydet();
      const log = S.logla("Uyarı yanıtı", `${kayit.secim}: ${kayit.gerekce}`, { hasta: h.takma_id });
      toast(`Yanıt kaydedildi (${log.id}).`);
      bitti(kayit, log);
    });
  }

  // =====================================================================
  // EKRAN 3 — Mobil bildirim (sorumlu hemşirenin telefonu)
  // =====================================================================
  let telefonAdimi = "kilit";
  function bildirim(id) {
    const h = hastaBul(id) || D.hastalar.find(x => x.yatak === 3);
    const s = M.skorla(h, SIM);
    const st = S.get();
    const guvenli = st.guvenliMod;
    const tetik = guvenli ? (s.news2?.toplam != null && s.news2.toplam >= 7) : (s.durum === "skor" && s.seviye === "yuksek");
    const ilk3 = (s.katkilar || []).filter(k => k.katki > 0).slice(0, 3);
    const baslik = guvenli ? `NEWS2 ${news2Metni(s.news2)} (güvenli mod)` : `Risk yüksek (${yuzde(s.risk || 0)})`;

    let ekran;
    if (h.servis !== D.servis.kod) {
      ekran = `<div class="phone-body"><h3>Bu telefona bildirim gitmez</h3><p class="small muted">Bu hasta ${esc(h.servis)} servisindedir. Bildirimleri, personel–vardiya ana verisine göre kendi servisindeki sorumlu hemşiresine gider. Acil erişim yalnızca görüntüleme içindir; bildirim akışını değiştirmez.</p><a class="btn" href="#/hasta/${h.id}">Hasta detayına dön</a></div>`;
    } else if (guvenli && s.news2?.eksikParametre) {
      ekran = `<div class="phone-body"><h3>NEWS2 hesaplanmadı</h3><p>Eksik veya geçersiz ölçümleri kontrol edin.</p><a class="btn" href="#/hasta/${h.id}">Hasta detayına dön</a></div>`;
    } else if (!tetik) {
      ekran = `<div class="phone-body"><h3>Bildirim yok</h3><p class="small muted">Bu hasta için eşik aşılmadı. Bildirimler yalnızca eşik aşıldığında ve son 4 saatte aynı hasta için bildirim gitmemişse gönderilir.</p><a class="btn" href="#/hasta/${h.id}">Hasta detayına dön</a></div>`;
    } else if (telefonAdimi === "kilit") {
      ekran = `<div class="lock">
        <div class="clock">${saat(SIM)}</div><div class="date">Perşembe, 14 Ekim</div>
        <button class="notif" id="bildirim-ac">
          <div class="app"><span>🩺 NÖBETÇİ</span><span>şimdi</span></div>
          <div><strong>Yatak ${h.yatak} · ${basHarf(h)}</strong></div>
          <div class="small">${esc(baslik)} · değerlendirme önerilir</div>
        </button>
        <p class="small" style="opacity:.75;text-align:center;margin-top:1rem">Kilit ekranında ad ve tanı gösterilmez.</p>
      </div>`;
    } else if (telefonAdimi === "detay") {
      ekran = `<div class="phone-body">
        <div class="row" style="justify-content:space-between"><strong>Yatak ${h.yatak} · ${esc(h.ad)} ${esc(h.soyad)}</strong><span class="badge high">▲ ${guvenli ? "NEWS2" : "Yüksek"}</span></div>
        ${guvenli ? `<div class="callout warn small">Güvenli mod: model kapalı. Bildirim NEWS2 ≥ 7 kuralından geldi.</div>` : `
        <div><span class="bignum" style="font-size:2rem;color:var(--critical)">${yuzde(s.risk)}</span> <span class="small muted">aralık ${yuzde(s.bant[0])}–${yuzde(s.bant[1])}</span></div>
        <div><strong class="small">Neden?</strong><ol class="reason-list small">${ilk3.map(k => `<li>${esc(gerekceCumlesi(k))}</li>`).join("")}</ol></div>`}
        <div class="small muted">Son vital: ${saat(s.sonVital.olcum)} (${sure(s.tazelikDk)} önce) · NEWS2 ${news2Metni(s.news2)}</div>
        ${(() => { const yd = yanitDurumu(h); return yd && yd.durum !== "yanitlandi" ? `<div class="small" style="color:var(--${yd.durum === "yanitsiz" ? "critical" : "warning"})">⏱ Yanıt penceresi ${YANIT_PENCERESI_DK} dk · ${yd.durum === "yanitsiz" ? "süre doldu (sistem sinyali)" : "son saat " + yd.bitisSaat}</div>` : ""; })()}
        <div class="callout neutral small">Bu bir öneridir, karar değildir. Hastayı değerlendirip yanıtınızı kaydedin.</div>
        <button class="btn primary" id="yanitla">Değerlendir ve yanıtla</button>
        <a class="btn" href="#/hasta/${h.id}">Tam gerekçeyi istasyonda aç</a>
      </div>`;
    } else if (telefonAdimi === "form") {
      ekran = `<div class="phone-body"><strong>Yatak ${h.yatak} · yanıt</strong><div id="telefon-form"></div></div>`;
    } else {
      const y = st.yanitlar[h.id] || {};
      ekran = `<div class="phone-body">
        <div class="callout info"><strong>✓ Yanıt kaydedildi</strong><br>${esc(y.secim || "")}<br><span class="small">${esc(y.gerekce || "")}</span></div>
        <p class="small muted">Yanıtınız servis panosunda görünür. Aynı hasta için 4 saat boyunca yeni bildirim gönderilmez (risk belirgin artmadıkça).</p>
        <button class="btn" id="bastan">Demo: kilit ekranına dön</button>
      </div>`;
    }

    return `
      <div class="page-head"><div><a href="#/hasta/${h.id}" class="small">← Hasta detayı</a><h1>Mobil bildirim</h1><p class="muted">Sorumlu hemşirenin telefonu: ${esc(S.ROLLER.hemsire.kim)}</p></div></div>
      <div class="phone-wrap">
        <div class="phone"><div class="phone-screen"><div class="phone-status"><span>${saat(SIM)}</span><span>5G ▮▮▮</span></div>${ekran}</div></div>
        <div class="side-notes stack">
          <div class="card"><h2>Bu ekrandaki yönetişim kararları</h2>
            <ul class="small" style="padding-left:1.1rem;margin:0">
              <li><strong>Maskeleme:</strong> kilit ekranında yalnızca yatak numarası ve baş harfler (Bölüm 6).</li>
              <li><strong>Alarm bütçesi:</strong> hemşire başına vardiyada en fazla 2 bildirim hedefi; bu vardiya: ${st.vardiyaBildirim}/2 (Bölüm 1).</li>
              <li><strong>Tekrar kuralı:</strong> aynı hasta için 4 saat içinde ikinci bildirim gitmez (iş sözlüğü: "Bildirim").</li>
              <li><strong>Yanıt penceresi:</strong> yanıt 30 dakika içinde beklenir; yanıtsızlık suç değil sistem sinyalidir ve yalnızca servis düzeyinde sayılır (iş sözlüğü: "Uyarı yanıtı").</li>
              <li><strong>İnsan onayı:</strong> yapılandırılmış yanıt zorunlu; geçersiz kılma ve "veri hatalı" için gerekçe zorunlu (Bölüm 1).</li>
              <li><strong>Kayıt politikası:</strong> yanıtlar bireysel performans değerlendirmesinde kullanılmaz (Bölüm 5).</li>
              <li><strong>Güvenli mod:</strong> model kapalıysa bildirim NEWS2 ≥ 7 kuralına döner (Bölüm 8).</li>
            </ul>
          </div>
          <div class="card"><h2>Bu bildirimi kim alır?</h2><p class="small">Bildirim, personel–vardiya ana verisine göre hastanın <strong>bugünkü sorumlu hemşiresine</strong> gider. Bu ana veri yanlışsa doğru uyarı yanlış kişiye gider; bu yüzden personel ve rol, ana veri varlıklarından biridir (Bölüm 2).</p></div>
          ${st.bildirimler[h.id] && !st.yanitlar[h.id] ? `<div class="card"><h2>Demo: yanıt gelmezse</h2>
            <p class="small">30 dakika içinde yanıt gelmediğinde panoda ne göründüğünü göstermek için süreyi ileri sarın. Kayıt servis düzeyinde tutulur; kişi alanı boş kalır.</p>
            ${st.yanitsizDemo ? '<span class="badge high">▲ yanıt penceresi aşıldı</span>' : '<button class="btn" id="yanitsiz-demo">30 dakika ileri sar</button>'}
          </div>` : ""}
        </div>
      </div>`;
  }
  function bildirimBagla(id) {
    const h = hastaBul(id) || D.hastalar.find(x => x.yatak === 3);
    const ac = $("#bildirim-ac");
    if (ac) ac.addEventListener("click", () => { telefonAdimi = "detay"; S.logla("Bildirim açıldı", `Yatak ${h.yatak} bildirimi mobilde açıldı`, { hasta: h.takma_id }); yonlendir(); });
    const y = $("#yanitla");
    if (y) y.addEventListener("click", () => { telefonAdimi = "form"; yonlendir(); });
    const f = $("#telefon-form");
    if (f) yanitFormu(f, h, () => { telefonAdimi = "tamam"; yonlendir(); }, null, () => { telefonAdimi = "detay"; yonlendir(); });
    const b = $("#bastan");
    if (b) b.addEventListener("click", () => { telefonAdimi = "kilit"; yonlendir(); });
    const yd = $("#yanitsiz-demo");
    if (yd) yd.addEventListener("click", () => {
      S.set({ yanitsizDemo: true });
      // Kişi alanı bilerek boş: yanıtsızlık servis düzeyinde sayılır (Bölüm 5, kayıtların kullanımı).
      S.logla("Yanıt penceresi aşıldı", `Yatak ${h.yatak} bildirimi ${YANIT_PENCERESI_DK} dk içinde yanıtlanmadı · servis düzeyi sayaca eklendi`, { hasta: h.takma_id, rol: "Sistem", kisi: "—" });
      toast("Demo: 30 dakika geçti. Panoda durum 'yanıtsız' olarak görünüyor.");
      yonlendir();
    });
  }

  // =====================================================================
  // EKRAN 4 — Geri bildirim ve itiraz akışı
  // =====================================================================
  const AKIS = {
    "Veri hatalı": ["Açık", "İncelemede", "Kaynakta düzeltildi", "Kapandı"],
    "Uyarı klinik olarak uygun değil": ["Açık", "İncelemede", "Kurula örüntü raporu", "Kapandı"],
    "KVKK m.11 başvurusu": ["Açık", "İncelemede", "Yanıtlandı"],
  };
  function itiraz() {
    const st = S.get();
    const kalite = st.rol === "kalite";
    const satir = i => {
      const adimlar = AKIS[i.tur] || ["Açık", "Kapandı"];
      const aktif = Math.max(0, adimlar.findIndex(a => i.durum.startsWith(a)));
      const kapandi = /Çözüldü|Kapandı|Yanıtlandı/.test(i.durum);
      return `<tr>
        <td><strong>${esc(i.id)}</strong><div class="small muted">${tarihSaat(i.zaman)}</div></td>
        <td>${esc(i.tur)}<div class="small muted">${esc(i.kaynak)} · ${esc(i.servis)} · ${esc(i.hasta)}</div></td>
        <td class="small">${esc(i.aciklama)}</td>
        <td class="small">${esc(i.kime)}<div class="muted">süre: ${esc(i.sla)}</div></td>
        <td><div class="pipeline">${adimlar.map((a, k) => `<span class="step ${kapandi || k < aktif ? "done" : k === aktif ? "now" : ""}">${a}</span>`).join("")}</div><div class="small muted" style="margin-top:.25rem">${esc(i.durum)}</div></td>
        <td>${kalite && !kapandi ? `<button class="btn" data-ilerlet="${esc(i.id)}">İlerlet</button>` : ""}</td>
      </tr>`;
    };
    return `
      <div class="page-head"><div><h1>Geri bildirim ve itiraz</h1>
        <p class="muted">Karardan etkilenen herkesin sesini duyurabileceği yer: hemşireler skora ve veriye itiraz eder, hastalar ve yakınları KVKK kapsamında başvurur.</p></div></div>
      <div class="grid g3" style="margin-bottom:1rem">
        <div class="card"><h3>Hemşire: "veri hatalı"</h3><p class="small">→ Klinik veri gözetmeni, 2 iş günü. Kaynakta düzeltilir; aynı hata tekrarlıyorsa kalite metriğine yansır.</p></div>
        <div class="card"><h3>Hemşire / hekim: "uyarı uygun değil"</h3><p class="small">→ Klinik veri gözetmeni haftalık inceler. Örüntü varsa (ör. KOAH hastalarında tekrarlayan uyarı) Klinik Kurul'na eşik veya model önerisi gider.</p></div>
        <div class="card"><h3>Hasta / yakını: başvuru</h3><p class="small">→ KVKK irtibat kişisi, yasal süre en geç 30 gün. Hasta hakkında üretilen skor geçmişi ve kullanılan veriler sade dille açıklanır.</p></div>
      </div>
      <div class="card" style="padding:0"><div class="table-wrap"><table>
        <thead><tr><th>No</th><th>Tür</th><th>Açıklama</th><th>Kime gitti</th><th>Durum</th><th></th></tr></thead>
        <tbody>${st.itirazlar.map(satir).join("")}</tbody></table></div></div>
      ${kalite ? "" : `<p class="small muted" style="margin-top:.6rem">Kayıtları ilerletme yetkisi veri gözetmeni ve kalite rolündedir. Yeni bildirim için hasta detayındaki "Veri hatalı bildir" düğmesini kullanın.</p>`}`;
  }
  function itirazBagla() {
    document.querySelectorAll("[data-ilerlet]").forEach(b => b.addEventListener("click", () => {
      const st = S.get();
      const i = st.itirazlar.find(x => x.id === b.dataset.ilerlet);
      const adimlar = AKIS[i.tur] || ["Açık", "Kapandı"];
      const aktif = Math.max(0, adimlar.findIndex(a => i.durum.startsWith(a)));
      i.durum = adimlar[Math.min(aktif + 1, adimlar.length - 1)];
      S.kaydet();
      S.logla("İtiraz durumu", `${i.id} → ${i.durum}`);
      yonlendir();
    }));
  }

  // ---------- Veri akışı kesintisi (sessiz hata izleme, Bölüm 8) ----------
  // Kural: 30 dk veri gelmezse tüm ekranlarda uyarı; 60 dk'da güvenli mod (S1).
  const KESINTI_UYARI_DK = 30, KESINTI_GUVENLI_DK = 60;
  const AKIS_KAYNAKLARI = ["Hemşire bilgi sistemi (vital)", "Laboratuvar (H1-LIS)", "HBYS (ADT, transfer)"];
  function veriAkisiKarti() {
    const k = S.get().kesinti;
    const durum = ad => !k || k.kaynak !== ad ? '<span class="badge low">● akıyor</span>'
      : `<span class="badge ${k.dk >= KESINTI_GUVENLI_DK ? "high" : "mid"}">${k.dk >= KESINTI_GUVENLI_DK ? "▲" : "◆"} ${k.dk} dk veri yok</span>`;
    let dugme;
    if (!k) dugme = `<button class="btn" id="kesinti-baslat">Demo: vital akışını kes (${KESINTI_UYARI_DK + 5} dk)</button>`;
    else if (k.dk < KESINTI_GUVENLI_DK) dugme = `<button class="btn danger" id="kesinti-ilerlet">${KESINTI_GUVENLI_DK} dakikaya ilerlet</button><button class="btn" id="kesinti-duzelt">Akış düzeldi</button>`;
    else dugme = `<button class="btn" id="kesinti-duzelt">Akış düzeldi</button><span class="small muted">Güvenli moddan çıkış yine Klinik Direktör onayıyla olur.</span>`;
    return `<div class="card" style="margin-bottom:1rem">
      <div class="row" style="justify-content:space-between"><h2>Veri akışı (sessiz hata izleme)</h2><span class="small muted">5 dakikada bir kontrol · sorumlu: Bilgi İşlem nöbetçisi</span></div>
      <p class="small muted">Bir karar destek ürününün en kötü hatası sessiz hatadır: veri gelmezse skor eski veriyle "her şey yolunda" gösterebilir. Kural: ${KESINTI_UYARI_DK} dakika veri gelmezse tüm ekranlarda uyarı çıkar, ${KESINTI_GUVENLI_DK} dakikada sistem kendiliğinden güvenli moda geçer (S1).</p>
      <div class="table-wrap"><table><thead><tr><th>Kaynak</th><th>Durum</th></tr></thead><tbody>
        ${AKIS_KAYNAKLARI.map(ad => `<tr><td>${esc(ad)}</td><td>${durum(ad)}</td></tr>`).join("")}
      </tbody></table></div>
      <div class="row" style="margin-top:.6rem">${dugme}</div>
    </div>`;
  }
  function veriAkisiBagla() {
    const bas = $("#kesinti-baslat");
    if (bas) bas.addEventListener("click", () => {
      const kaynak = AKIS_KAYNAKLARI[0];
      S.set({ kesinti: { kaynak, dk: KESINTI_UYARI_DK + 5 } });
      S.logla("Veri akışı kesintisi", `${kaynak}: ${KESINTI_UYARI_DK + 5} dk veri yok · tüm ekranlarda uyarı · Bilgi İşlem nöbetçisi bilgilendirildi`, { rol: "Sistem", kisi: "Akış izleyici" });
      toast("Demo: vital akışı kesildi. Tüm ekranlarda uyarı görünüyor.");
      yonlendir();
    });
    const ilerlet = $("#kesinti-ilerlet");
    if (ilerlet) ilerlet.addEventListener("click", () => {
      const st = S.get(), kaynak = st.kesinti.kaynak;
      const olayNo = "S1-0425";
      S.set({
        kesinti: { kaynak, dk: KESINTI_GUVENLI_DK },
        guvenliMod: true,
        guvenliModNedeni: `Otomatik: ${kaynak} akışı ${KESINTI_GUVENLI_DK} dk'dır kesik (sessiz hata kuralı, ${olayNo})`,
        ekOlaylar: st.ekOlaylar.filter(o => o.id !== olayNo).concat([{ id: olayNo, duzey: "S1", baslik: `${kaynak} akışı ${KESINTI_GUVENLI_DK} dk kesik: sessiz hata`, durum: "Güvenli mod otomatik açıldı · KD 1 saat içinde bilgilendirildi · kök neden 72 saatte", sahip: "Bilgi İşlem nöbetçisi" }]),
      });
      S.logla("Güvenli mod AÇILDI (otomatik)", `${olayNo}: ${kaynak} akışı ${KESINTI_GUVENLI_DK} dk kesik`, { rol: "Sistem", kisi: "Akış izleyici" });
      S.logla("Bildirim", "Klinik Direktör'e güvenli mod bildirimi gönderildi (1 saat kuralı)", { rol: "Sistem", kisi: "Nöbetçi" });
      toast(`${KESINTI_GUVENLI_DK} dakika doldu: sistem güvenli moda geçti, S1 olayı açıldı.`);
      yonlendir();
    });
    const duzelt = $("#kesinti-duzelt");
    if (duzelt) duzelt.addEventListener("click", () => {
      const st = S.get(), kaynak = st.kesinti.kaynak;
      st.ekOlaylar.forEach(o => { if (o.id === "S1-0425") o.durum = "Akış düzeldi · kök neden analizi sürüyor · normal moda dönüş KD onayı bekliyor"; });
      S.set({ kesinti: null, ekOlaylar: st.ekOlaylar });
      S.logla("Veri akışı yeniden başladı", `${kaynak} akışı düzeldi${st.guvenliMod ? " · güvenli mod KD onayına kadar sürüyor" : ""}`, { rol: "Sistem", kisi: "Akış izleyici" });
      toast(st.guvenliMod ? "Akış düzeldi. Güvenli mod, Klinik Direktör onayına kadar sürüyor." : "Akış düzeldi; uyarı kalktı.");
      yonlendir();
    });
  }

  // =====================================================================
  // EKRAN 10 — Veri kalitesi kontrol paneli
  // =====================================================================
  // Servisin anlık görünümü. İzleme ekranındaki dönemsel özetten bağımsızdır.
  function kaliteOlc() {
    const liste = skorlar();
    const lab = D.hastalar.flatMap(h => h.labs.filter(l => l.olcum <= SIM));
    const say = test => liste.filter(({ s }) => test(s)).length;
    const olcum = say(s => s.sonVital);
    const eksik = say(s => M.TEMEL_VITALLER.some(k => s.sonVital?.[k] == null));
    const eski = say(s => s.tazelikDk > M.BAYAT_SAAT * 60);
    // Laboratuvar karantinası "Birim uyumu" satırında sayılır; burada yalnızca vital alanları.
    const vitalAlani = x => M.TEMEL_VITALLER.includes(x.alan);
    const hatali = say(s => s.sorunlar.some(vitalAlani));
    const karantina = lab.filter(l => l.durum === "karantina").length;
    return [
      ["tam", "Eksiksiz kayıt", liste.length, eksik, "Eksik ölçüm", "Hemşirelik hizmetleri müdürü",
        "Beş temel vital bulgu, bilinç ve oksijen desteği alanlarını kontrol edin. Eksikleri kaynak sistemde doğrulayın."],
      ["yeni", "Güncel ölçüm", olcum, eski, "Eski ölçüm", "Servis sorumlu hemşiresi",
        `Son ölçümü ${M.BAYAT_SAAT} saatten eski kayıtların ölçüm ve giriş zamanlarını karşılaştırın.`],
      ["aralik", "Geçerlilik kontrolü", olcum, hatali, "Aralık dışı değer", "Klinik veri gözetmeni",
        "Modelin aralık kontrolüne takılan değerleri kaynağıyla karşılaştırın. Eksik alanlar ayrı izlenir."],
      ["lab", "Birim uyumu", lab.length, karantina, "Karantinadaki sonuç", "Laboratuvar veri gözetmeni",
        "Laboratuvar birimini ve dönüşüm kuralını doğrulayın. Karantinadaki sonuçları skora katmayın."],
    ].map(([id, ad, toplam, sorun, neden, sorumlu, eylem]) => ({
      id, ad, toplam, sorun, neden, sorumlu, eylem, birim: id === "lab" ? "laboratuvar sonucu" : "kayıt",
      durum: S.get().kaliteTakip[id] || "Açık",
    }));
  }

  function kalitePaneli() {
    const metrikler = kaliteOlc();
    return `<div class="row" style="justify-content:space-between">
      <h1>Veri kalitesi kontrol paneli</h1>
      <a href="#/veri-sozlugu">Veri sözlüğünü aç →</a>
      <button class="btn" id="kalite-csv">CSV indir</button></div>
      <p class="muted">${esc(D.hastalar[0]?.servis || "Servis")} · ${D.hastalar.length} sentetik hasta · ${tarihSaat(SIM)} itibarıyla</p>
      <div class="grid g4">${metrikler.map(m => {
        const uygun = m.toplam - m.sorun;
        return `<div class="card kpi"><div class="label">${m.ad}</div>
          <div class="value">${m.toplam ? "%" + (100 * uygun / m.toplam).toLocaleString("tr-TR", { maximumFractionDigits: 1 }) : "—"}</div>
          ${m.toplam ? `<progress style="width:100%;accent-color:var(--accent)" aria-label="${m.ad}" value="${uygun}" max="${m.toplam}"></progress>
          <div class="sub">${uygun} / ${m.toplam} ${m.birim} uygun</div>` : "Veri yok"}</div>`;
      }).join("")}</div>
      <p class="small muted">İlk üç kontrol her hastanın son ölçümünü kullanır. Ölçümü olmayan kayıt yalnızca eksiksizlik hesabına girer.
      Birim uyumu tüm laboratuvar sonuçlarını kapsar. Aynı kayıt birden fazla kontrolde sorun gösterebilir.</p>
      <section class="card">
        <div class="row" style="justify-content:space-between"><h2>İnceleme listesi</h2>
        <label>Durum <select id="kalite-filtre"><option>Tümü</option><option>Açık</option><option>Atandı</option><option>İncelendi</option></select></label></div>
        <div class="table-wrap"><table><thead><tr><th>Sorun</th><th>Önerilen işlem</th><th>Sorumlu</th><th>Durum</th><th>İşlem</th></tr></thead>
        <tbody id="kalite-liste"></tbody></table></div>
        <p class="small muted">Atamalar bu tarayıcıda simüle edilir. İncelemeyi tamamlamak kaynak veriyi ve oranları değiştirmez.
        <a href="#/kayitlar">Denetim kaydını aç →</a></p>
        <div role="status" id="kalite-mesaj"></div>
      </section>`;
  }

  function kaliteBagla() {
    const filtre = $("#kalite-filtre"), tablo = $("#kalite-liste");
    const adim = {
      "Açık": ["Sorumluya ata", "Atandı"],
      "Atandı": ["İncelemeyi tamamla", "İncelendi"],
      "İncelendi": ["Yeniden aç", "Açık"],
    };
    function listele() {
      const satirlar = kaliteOlc().filter(m => m.sorun && (filtre.value === "Tümü" || filtre.value === m.durum));
      tablo.innerHTML = satirlar.map(m => `<tr><td><strong>${m.neden}</strong><br>${m.sorun} ${m.birim}</td>
        <td class="small">${m.eylem}</td><td>${m.sorumlu}</td>
        <td><span class="badge ${m.durum === "Açık" ? "high" : m.durum === "Atandı" ? "mid" : "low"}">${m.durum}</span></td>
        <td><button class="btn" data-kontrol="${m.id}">${adim[m.durum][0]}</button></td></tr>`).join("")
        || '<tr><td colspan="5">Bu görünümde inceleme yok.</td></tr>';
    }
    filtre.onchange = listele;
    tablo.onclick = e => {
      const m = kaliteOlc().find(x => x.id === e.target.dataset.kontrol);
      if (!m || S.get().rol !== "kalite") return;
      const yeni = adim[m.durum][1];
      S.set({ kaliteTakip: { ...S.get().kaliteTakip, [m.id]: yeni } });
      const mesaj = `${m.neden} · ${m.sorumlu} · ${m.durum} → ${yeni}`;
      S.logla("Veri kalitesi incelemesi", mesaj);
      $("#kalite-mesaj").textContent = mesaj;
      listele();
    };
    listele();
    $("#kalite-csv").onclick = () => {
      const veri = [["Simülasyon zamanı", "Kontrol", "Birim", "Toplam", "Sorun", "Sorumlu", "Durum"],
        ...kaliteOlc().map(m => [SIM, m.ad, m.birim, m.toplam, m.sorun, m.sorumlu, m.sorun ? m.durum : "—"])];
      const csv = veri.map(r => r.join(";")).join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
      a.download = "veri-kalitesi.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      S.logla("Veri kalitesi", "Toplu CSV raporu oluşturuldu");
    };
  }

  // EKRAN 5 — Yönetici izleme paneli
  function izleme() {
    const I = D.izleme, st = S.get();
    const sonPPV = I.ppv[I.ppv.length - 1], sonDuy = I.duyarlilik[I.duyarlilik.length - 1], sonN2 = I.news2_duyarlilik[I.news2_duyarlilik.length - 1];
    const maxYuk = I.alarm_yuku.reduce((a, b) => b.deger > a.deger ? b : a);
    const genel = I.adillik[0].deger;
    const ihlaller = I.adillik.filter(g => Math.abs(g.deger - genel) > 0.05 + 1e-9);
    const vkIhlal = I.veri_kalitesi.filter(v => v.durum === "ihlal").length;
    const durumRozet = (ok, uyari) => ok ? `<span class="badge low">● uygun</span>` : uyari ? `<span class="badge mid">◆ sınırda</span>` : `<span class="badge high">▲ ihlal</span>`;
    const olaylar = st.ekOlaylar.concat(I.olaylar);

    return `
      <div class="page-head"><div><h1>İzleme paneli</h1>
        <p class="muted">Pilot 12. hafta · H1 ve H2 · tüm metrikler servis veya alt grup düzeyinde toplu; hasta adı yoktur. 10'dan küçük hücreler gizlenir.</p></div>
        <div class="row">
          ${st.guvenliMod ? `<button class="btn primary" id="normal-mod">Normal moda dön (KD onayı)</button>` : `<button class="btn danger" id="guvenli-mod">Güvenli moda geç</button>`}
        </div>
      </div>
      <div class="grid g4" style="margin-bottom:1rem">
        <div class="card kpi"><div class="label">PPV (son hafta)</div><div class="value">${yuzde(sonPPV)}</div><div class="sub">hedef ≥ %20 · ${durumRozet(sonPPV > 0.2, sonPPV === 0.2)}</div></div>
        <div class="card kpi"><div class="label">Duyarlılık (son hafta)</div><div class="value">${yuzde(sonDuy)}</div><div class="sub">NEWS2: ${yuzde(sonN2)} · +${Math.round((sonDuy - sonN2) * 100)} puan</div></div>
        <div class="card kpi"><div class="label">En yüksek alarm yükü</div><div class="value">${maxYuk.deger.toFixed(1)}</div><div class="sub">${esc(maxYuk.servis)} · bütçe 2 · ${durumRozet(maxYuk.deger <= 2)}</div></div>
        <div class="card kpi"><div class="label">Açık olay</div><div class="value">${olaylar.length}</div><div class="sub">${olaylar.filter(o => o.duzey === "S1").length ? olaylar.filter(o => o.duzey === "S1").length + " × S1 · " : ""}${olaylar.filter(o => o.duzey === "S2").length} × S2 · ${vkIhlal} veri kalitesi ihlali</div></div>
      </div>
      ${veriAkisiKarti()}

      <div class="card" style="margin-bottom:1rem">
        <h2>Açık olaylar</h2>
        <div class="table-wrap"><table><thead><tr><th>No</th><th>Düzey</th><th>Olay</th><th>Durum</th><th>Sahip</th></tr></thead><tbody>
        ${olaylar.map(o => `<tr><td>${esc(o.id)}</td><td><span class="badge ${o.duzey === "S1" ? "high" : o.duzey === "S2" ? "mid" : "neutral"}">${o.duzey}</span></td><td>${esc(o.baslik)}</td><td class="small">${esc(o.durum)}</td><td class="small">${esc(o.sahip)}</td></tr>`).join("")}
        </tbody></table></div>
      </div>

      <div class="grid g2">
        <div class="card">
          <h2>Başarım: PPV ve duyarlılık, haftalık</h2>
          <div class="legend"><span><i style="background:${Ch.C.s1}"></i>Nöbetçi duyarlılık</span><span><i style="background:${Ch.C.s1};opacity:.45"></i>NEWS2 duyarlılık (kesikli)</span><span><i style="background:${Ch.C.s2}"></i>Nöbetçi PPV</span></div>
          ${Ch.cizgi({ etiketler: I.haftalar, seriler: [
            { ad: "Nöbetçi duyarlılık", degerler: I.duyarlilik, renk: Ch.C.s1 },
            { ad: "NEWS2 duyarlılık", degerler: I.news2_duyarlilik, renk: "#8fb8ea", kesikli: true },
            { ad: "Nöbetçi PPV", degerler: I.ppv, renk: Ch.C.s2 },
          ], yMax: 0.8, referanslar: [{ y: 0.2, etiket: "PPV hedefi %20" }] })}
          <p class="small muted">PPV son 4 haftadır düşüyor (%26 → %20). Eşik bu hafta hedefe indi; iki hafta %15'in altına düşerse S2 olayı açılır.</p>
          ${Ch.tablo(["Hafta", "Duyarlılık", "NEWS2 duyarlılık", "PPV"], I.haftalar.map((h, i) => [h, yuzde(I.duyarlilik[i]), yuzde(I.news2_duyarlilik[i]), yuzde(I.ppv[i])]))}
        </div>
        <div class="card">
          <h2>Adillik: alt gruplarda duyarlılık</h2>
          <p class="small muted">Mavi bant genel duyarlılığın ±5 puanıdır (fırsat eşitliği, Bölüm 7). Bandın dışı kurula olay olarak bildirilir.</p>
          ${Ch.adillik({ gruplar: I.adillik, genel })}
          <p class="small"><strong>${ihlaller.length} grup bant dışında:</strong> ${esc(ihlaller.map(g => g.grup).join(", "))}. * n &lt; 30: küçük örneklem; tek başına karar gerekçesi değildir.</p>
          ${Ch.tablo(["Alt grup", "Duyarlılık", "Olay sayısı (n)"], I.adillik.map(g => [g.grup, yuzde(g.deger), g.n]))}
        </div>
        <div class="card">
          <h2>Alarm yükü: hemşire başına vardiyada bildirim</h2>
          ${Ch.yatayCubuk({ ogeler: I.alarm_yuku.map(a => ({ etiket: a.servis, deger: a.deger, ihlal: a.deger > 2 })), max: 3, esik: 2, esikEtiket: "bütçe 2", bicim: v => v.toFixed(1), etiketGenislik: 110 })}
          <p class="small muted">H2-DAH-01 3 gündür bütçenin üstünde: eşik gözden geçirme önerisi model teknik sorumlusu ve hemşirelik hizmetleri müdürüne gitti; karar Klinik Direktör'de. <a href="#/esik">Etki raporunu hazırla →</a></p>
          ${Ch.tablo(["Servis", "Bildirim / hemşire / vardiya"], I.alarm_yuku.map(a => [a.servis, a.deger.toFixed(1)]))}
        </div>
        <div class="card">
          <h2>Girdi kayması (PSI, son hafta)</h2>
          ${Ch.yatayCubuk({ ogeler: I.psi.map(p => ({ etiket: p.ozellik, deger: p.deger, ihlal: p.deger > 0.2 })), max: 0.3, esik: 0.2, esikEtiket: "eşik 0,2", bicim: v => v.toFixed(2), etiketGenislik: 120 })}
          <p class="small muted">${esc(I.psi_not)}</p>
          ${Ch.tablo(["Özellik", "PSI"], I.psi.map(p => [p.ozellik, p.deger.toFixed(2)]))}
        </div>
        <div class="card">
          <h2>Kalibrasyon (son ay)</h2>
          <div class="grid g2" style="align-items:center">
            ${Ch.kalibrasyon({ noktalar: I.kalibrasyon })}
            <p class="small">Noktalar kesikli köşegene yakınsa skor güvenilir bir olasılıktır. En yüksek dilimde model riski biraz <strong>abartıyor</strong> (tahmin %46, gözlenen %41). Eğim hedef aralıkta (0,8–1,2).</p>
          </div>
          ${Ch.tablo(["Tahmin edilen", "Gözlenen"], I.kalibrasyon.map(([t, g]) => [yuzde(t), yuzde(g)]))}
        </div>
        <div class="card">
          <h2>Geçersiz kılma gerekçeleri (son 4 hafta)</h2>
          ${Ch.yatayCubuk({ ogeler: I.gecersiz_kilma.map(g => ({ etiket: g.neden, deger: g.adet })), max: 50, bicim: v => v, etiketGenislik: 230 })}
          <p class="small muted">"Klinik olarak uygun değil" oranı %38 (eşik %70). Kronik bulgu gerekçeleri KOAH hastalarında örüntü oluşturuyor: GB-198.</p>
        </div>
        <div class="card">
          <h2>Uyarı yanıtları: 30 dakika penceresi</h2>
          <p class="small muted">Bildirimlerin 30 dakika içinde yanıtlanma oranı, son 4 hafta, servis düzeyinde. Kişi bazında rapor yoktur (Bölüm 5).</p>
          ${Ch.yatayCubuk({ ogeler: I.yanit_penceresi.map(y => ({ etiket: y.servis, deger: y.oran, ihlal: y.oran < 0.8 })), max: 1, esik: 0.8, esikEtiket: "eşik %80", bicim: v => yuzde(v), etiketGenislik: 110 })}
          <p class="small">En düşük oran (${esc(I.yanit_penceresi.reduce((a, b) => b.oran < a.oran ? b : a).servis)}), alarm bütçesini aşan serviste. <strong>Yanıtsızlık suç değil sistem sinyalidir:</strong> eylem, alarm yükü ve personel planının incelenmesidir; bireysel kayıtlara bakılmaz.</p>
          <p class="small muted">Bu vardiya H1-DAH-03: ${Object.keys(st.bildirimler).length} bildirim · ${D.hastalar.filter(h => { const y = yanitDurumu(h); return y && y.durum === "yanitsiz"; }).length} yanıtsız.</p>
          ${Ch.tablo(["Servis", "30 dk içinde yanıt", "Medyan yanıt süresi"], I.yanit_penceresi.map(y => [y.servis, yuzde(y.oran), y.medyan_dk + " dk"]))}
        </div>
      </div>

      <div class="card" style="margin-top:1rem">
        <h2>Veri kalitesi (Bölüm 3 metrikleri)</h2>
        <p><a href="#/veri-kalitesi">Servisteki veri sorunlarını incele →</a></p>
        <div class="table-wrap"><table><thead><tr><th>Metrik</th><th>Şu an</th><th>Eşik</th><th>Durum</th><th>Sorumlu rol</th></tr></thead><tbody>
          ${I.veri_kalitesi.map(v => `<tr><td>${esc(v.metrik)}</td><td class="num">${esc(v.deger)}</td><td class="num">${esc(v.esik)}</td><td>${v.durum === "ihlal" ? '<span class="badge high">▲ ihlal</span>' : '<span class="badge low">● uygun</span>'}</td><td class="small">${esc(v.sorumlu)}</td></tr>`).join("")}
        </tbody></table></div>
      </div>`;
  }
  function izlemeBagla() {
    veriAkisiBagla();
    const g = $("#guvenli-mod");
    if (g) g.addEventListener("click", () => modal(`
      <h2>Güvenli moda geç</h2>
      <p class="small">Model devre dışı kalır; tüm ekranlarda yalnızca NEWS2 gösterilir ve bildirimler NEWS2 ≥ 7 kuralına döner.</p>
      <div class="callout info small">Bu yetki <strong>önceden tanımlıdır</strong>: model teknik sorumlusu ya da Bilgi İşlem nöbetçisi beklemeden geçirir. Klinik Direktör 1 saat içinde otomatik bilgilendirilir. Normal moda dönüş yalnızca Klinik Direktör onayıyla olur (Bölüm 5).</div>
      <label class="field" for="gm-neden">Gerekçe (olay numarasıyla)</label>
      <textarea id="gm-neden" placeholder="ör. S1: bildirimler yanlış hemşireye gidiyor (personel ana verisi hatası)"></textarea>
      <div class="err" id="gm-hata"></div>
      <div class="row" style="justify-content:flex-end;margin-top:.8rem"><button class="btn" data-kapat>Vazgeç</button><button class="btn danger" id="gm-onay">Güvenli moda geç</button></div>`, (el, kapat) => {
      el.querySelector("#gm-onay").addEventListener("click", () => {
        const n = el.querySelector("#gm-neden").value.trim();
        if (n.length < 10) { el.querySelector("#gm-hata").textContent = "Gerekçe en az 10 karakter olmalı."; return; }
        S.set({ guvenliMod: true, guvenliModNedeni: n });
        S.logla("Güvenli mod AÇILDI", n);
        S.logla("Bildirim", "Klinik Direktör'e güvenli mod bildirimi gönderildi (1 saat kuralı)");
        kapat(); toast("Güvenli mod açıldı. Klinik Direktör bilgilendirildi."); yonlendir();
      });
    }));
    const n = $("#normal-mod");
    if (n) n.addEventListener("click", () => modal(`
      <h2>Normal moda dönüş</h2>
      <p class="small">Model yeniden devreye girer. Bu işlem yalnızca Klinik Direktör onayıyla yapılabilir.</p>
      <label class="small"><input type="checkbox" id="kd-onay"> Klinik Direktör'ün yazılı onayı alındı ve kök neden giderildi.</label>
      <label class="field" for="kd-not">Onay referansı</label><input type="text" id="kd-not" placeholder="ör. KD onayı, e-posta 14.10.2027 11:20">
      <div class="err" id="kd-hata"></div>
      <div class="row" style="justify-content:flex-end;margin-top:.8rem"><button class="btn" data-kapat>Vazgeç</button><button class="btn primary" id="kd-tamam">Normal moda dön</button></div>`, (el, kapat) => {
      el.querySelector("#kd-tamam").addEventListener("click", () => {
        if (!el.querySelector("#kd-onay").checked || el.querySelector("#kd-not").value.trim().length < 5) { el.querySelector("#kd-hata").textContent = "Onay kutusunu işaretleyin ve onay referansını yazın."; return; }
        S.set({ guvenliMod: false, guvenliModNedeni: null });
        S.logla("Güvenli mod KAPATILDI", "KD onayı: " + el.querySelector("#kd-not").value.trim());
        kapat(); toast("Normal moda dönüldü."); yonlendir();
      });
    }));
  }

  // =====================================================================
  // EKRAN 9 — Eşik yönetimi ve etki raporu (RACI faaliyet 1)
  // =====================================================================
  const BUTCE = 2;            // Bölüm 1: hemşire başına vardiyada en fazla 2 bildirim
  const HEMSIRE_SERVIS = 8;   // Bölüm 8 varsayımı: servis başına ortalama 8 hemşire
  let esikSecim = null, esikGerekce = "";
  const etkiBul = e => D.izleme.esik_etki.reduce((a, b) => Math.abs(b.esik - e) < Math.abs(a.esik - e) ? b : a);
  function olcutler(r) {
    const fark = Math.round((r.duyarlilik - r.news2_duyarlilik) * 100);
    return [
      { ad: "Alarm bütçesi: hemşire başına vardiyada ≤ 2 bildirim", ok: r.bildirim <= BUTCE, deger: r.bildirim.toFixed(1), kati: true, kaynak: "Bölüm 1 ve 5 · kurulun koyduğu kısıt" },
      { ad: "PPV ≥ %20", ok: r.ppv >= 0.2 - 1e-9, deger: yuzde(r.ppv), kaynak: "Model kartı · kabul ölçütü" },
      { ad: "Duyarlılık ≥ %60", ok: r.duyarlilik >= 0.6 - 1e-9, deger: yuzde(r.duyarlilik), kaynak: "Model kartı · kabul ölçütü" },
      { ad: "Aynı alarm oranında NEWS2'den ≥ 5 puan yüksek duyarlılık", ok: fark >= 5, deger: `+${fark} puan`, kaynak: "Model kartı · kabul ölçütü" },
      { ad: "Alt gruplar arası duyarlılık farkı ≤ 5 puan", ok: r.alt_grup_fark <= 5, deger: `${r.alt_grup_fark} puan`, kaynak: "Bölüm 7 · fırsat eşitliği" },
    ];
  }
  const olcutRozet = c => c.ok ? '<span class="badge low">● sağlanıyor</span>' : `<span class="badge ${c.kati ? "high" : "mid"}">${c.kati ? "▲ kısıt aşılıyor" : "◆ sağlanmıyor"}</span>`;

  function esikKarsilastirma(secim) {
    const mevcut = M.ESIK_BILDIRIM;
    const r0 = etkiBul(mevcut), r = etkiBul(secim);
    const o0 = olcutler(r0), o = olcutler(r);
    return `<div class="table-wrap"><table>
        <thead><tr><th>Ölçüt</th><th>Şu an (${yuzde(mevcut)})</th><th>Önerilen (${yuzde(secim)})</th></tr></thead>
        <tbody>${o.map((c, i) => `<tr><td class="small">${esc(c.ad)}<div class="muted">${esc(c.kaynak)}</div></td><td class="num small">${esc(o0[i].deger)}<br>${olcutRozet(o0[i])}</td><td class="num small">${esc(c.deger)}<br>${olcutRozet(c)}</td></tr>`).join("")}</tbody>
      </table></div>
      <p class="small" style="margin-top:.6rem">Servis başına vardiyada beklenen toplam bildirim: <strong class="num">${Math.round(r0.bildirim * HEMSIRE_SERVIS)} → ${Math.round(r.bildirim * HEMSIRE_SERVIS)}</strong> (servis başına 8 hemşire varsayımı).</p>
      ${!o[0].ok ? `<div class="callout crit small">Bu eşik alarm bütçesini aşıyor. Bütçe kurulda pazarlıkla belirlenen bir kısıttır; Klinik Direktör eşiği bu kısıt içinde seçer, kısıtı tek başına değiştiremez (Bölüm 5, "Hassasiyet mi, alarm yükü mü?").</div>` : ""}`;
  }

  function esikEkrani() {
    const st = S.get();
    const mevcut = M.ESIK_BILDIRIM;
    if (esikSecim == null) esikSecim = mevcut;
    const T = D.izleme.esik_etki;
    const talep = st.esikTalebi;
    const hepsiniSaglayan = T.filter(x => olcutler(x).every(c => c.ok));
    const etiketler = T.map(x => yuzde(x.esik));

    let kdKart = "";
    if (talep) {
      const o = olcutler(etkiBul(talep.yeni));
      const butceIhlal = !o[0].ok;
      const digerIhlal = o.slice(1).filter(c => !c.ok);
      kdKart = `<div class="card">
        <h2>2 · Klinik Direktör: onay</h2>
        <p class="small muted">Etki raporu <strong>${esc(talep.id)}</strong> · ${tarihSaat(talep.zaman)} · hazırlayan: model teknik sorumlusu</p>
        <p><strong class="num">${yuzde(talep.eski)} → ${yuzde(talep.yeni)}</strong></p>
        <p class="small"><strong>Gerekçe:</strong> ${esc(talep.gerekce)}</p>
        <ul class="small" style="padding-left:1.1rem">${o.map(c => `<li>${esc(c.ad)}: <strong>${esc(c.deger)}</strong> ${olcutRozet(c)}</li>`).join("")}</ul>
        ${butceIhlal ? `<div class="callout crit small">Bu öneri onaylanamaz: alarm bütçesini aşıyor. Önce kurulun bütçeyi değiştirmesi gerekir.</div>` : `
          ${digerIhlal.length ? `<div class="callout warn small">${digerIhlal.length} kabul ölçütü bu eşikte sağlanmıyor. Onaylanırsa bu durum onay kaydına yazılır ve kurulun bir sonraki toplantısına taşınır.</div>` : ""}
          <label class="small" style="display:block;margin-top:.6rem"><input type="checkbox" id="kd-okudu"> Etki raporunu okudum; beklenen bildirim, PPV, duyarlılık ve alt grup etkilerini kabul ediyorum.</label>
          <label class="field" for="kd-ref">Onay referansı</label><input type="text" id="kd-ref" placeholder="ör. KD onayı, kurul 10/2027">`}
        <div class="err" id="kd-esik-hata"></div>
        <div class="row" style="justify-content:flex-end;margin-top:.6rem">
          <button class="btn" id="esik-reddet">Reddet</button>
          <button class="btn primary" id="esik-onayla" ${butceIhlal ? "disabled" : ""}>Onayla ve yürürlüğe al</button>
        </div>
      </div>`;
    }

    return `
      <div class="page-head"><div><h1>Eşik yönetimi ve etki raporu</h1>
        <p class="muted">RACI faaliyet 1 · model teknik sorumlusu hazırlar (R) · Klinik Direktör onaylar (A). Etki raporu olmadan onay verilemez (Bölüm 5).</p></div>
        <div class="card" style="padding:.6rem .9rem"><div class="small muted">Yürürlükteki bildirim eşiği</div><div><strong class="num" style="font-size:1.3rem">${yuzde(mevcut)}</strong></div></div>
      </div>
      <div class="callout info small" style="margin-bottom:1rem">Prototipte iki adım aynı ekranda gösterilir. Gerçekte etki raporunu model teknik sorumlusu, onayı Klinik Direktör kendi oturumunda verir (görev ayrılığı). Değerler doğrulama kümesinden hesaplanmış varsayılan sentetik değerlerdir.</div>
      <div class="split">
        <div class="stack">
          <div class="card">
            <h2>1 · Teknik sorumlu: eşiği dene</h2>
            <label class="field" for="esik-kaydir">Önerilen eşik: <span id="esik-deger" class="num">${yuzde(esikSecim)}</span></label>
            <input type="range" id="esik-kaydir" min="0.15" max="0.60" step="0.05" value="${esikSecim}" style="width:100%" ${talep ? "disabled" : ""}>
            <div class="row small muted" style="justify-content:space-between"><span>%15 · daha çok uyarı</span><span>%60 · daha az uyarı</span></div>
            <div id="esik-karsilastirma" style="margin-top:.6rem">${esikKarsilastirma(esikSecim)}</div>
            <label class="field" for="esik-gerekce">Değişiklik gerekçesi</label>
            <textarea id="esik-gerekce" placeholder="ör. H2-DAH-01'de alarm yükü 3 gündür bütçenin üstünde" ${talep ? "disabled" : ""}>${esc(esikGerekce)}</textarea>
            <div class="err" id="esik-hata"></div>
            <div class="row" style="margin-top:.6rem"><button class="btn primary" id="esik-gonder" ${talep ? "disabled" : ""}>Etki raporunu oluştur, onaya gönder</button>${talep ? '<span class="small muted">Onay bekleyen bir öneri var.</span>' : ""}</div>
          </div>
          ${kdKart}
        </div>
        <div class="stack">
          <div class="card">
            <h2>Eşik bir ödünleşimdir</h2>
            <p class="small muted">Eşik düştükçe daha çok kötüleşme yakalanır, ama hemşireye giden bildirim artar ve her bildirimin isabeti (PPV) düşer.</p>
            <h3>Hemşire başına vardiyada bildirim</h3>
            ${Ch.cizgi({ etiketler, seriler: [{ ad: "Bildirim", degerler: T.map(x => x.bildirim), renk: Ch.C.s2 }], yMax: 4, yBicim: v => v.toFixed(1), referanslar: [{ y: BUTCE, etiket: "alarm bütçesi 2" }], yukseklik: 180 })}
            <h3>Duyarlılık ve PPV</h3>
            <div class="legend"><span><i style="background:${Ch.C.s1}"></i>Nöbetçi duyarlılık</span><span><i style="background:#8fb8ea"></i>NEWS2 duyarlılık, aynı alarm oranında (kesikli)</span><span><i style="background:${Ch.C.s2}"></i>PPV</span></div>
            ${Ch.cizgi({ etiketler, seriler: [
              { ad: "Nöbetçi duyarlılık", degerler: T.map(x => x.duyarlilik), renk: Ch.C.s1 },
              { ad: "NEWS2 duyarlılık", degerler: T.map(x => x.news2_duyarlilik), renk: "#8fb8ea", kesikli: true },
              { ad: "PPV", degerler: T.map(x => x.ppv), renk: Ch.C.s2 },
            ], yMax: 1, referanslar: [{ y: 0.2, etiket: "PPV hedefi %20" }, { y: 0.6, etiket: "duyarlılık hedefi %60" }], yukseklik: 200 })}
            ${hepsiniSaglayan.length ? "" : `<div class="callout warn small"><strong>Hiçbir eşik beş ölçütü birlikte sağlamıyor.</strong> Alt grup farkını 5 puana indiren tek eşik (%15) alarm bütçesini neredeyse iki katına çıkarıyor. Bu bir eşik sorunu değil: 18–44 yaş grubundaki düşük duyarlılık kalibrasyon ve veriyle çözülmeli (olay S2-0418). Eşiği oynatmak adillik sorununu gizler, çözmez.</div>`}
            ${Ch.tablo(["Eşik", "Bildirim / hemşire / vardiya", "PPV", "Duyarlılık", "NEWS2 duyarlılık", "Alt grup farkı"], T.map(x => [yuzde(x.esik), x.bildirim.toFixed(1), yuzde(x.ppv), yuzde(x.duyarlilik), yuzde(x.news2_duyarlilik), x.alt_grup_fark + " puan"]))}
          </div>
        </div>
      </div>`;
  }
  function esikBagla() {
    const k = $("#esik-kaydir");
    if (k) k.addEventListener("input", () => {
      esikSecim = Math.round(parseFloat(k.value) * 100) / 100;
      $("#esik-deger").textContent = yuzde(esikSecim);
      $("#esik-karsilastirma").innerHTML = esikKarsilastirma(esikSecim);
    });
    const g = $("#esik-gerekce");
    if (g) g.addEventListener("input", () => { esikGerekce = g.value; });
    const gonder = $("#esik-gonder");
    if (gonder) gonder.addEventListener("click", () => {
      const mevcut = M.ESIK_BILDIRIM;
      if (Math.abs(esikSecim - mevcut) < 1e-9) { $("#esik-hata").textContent = "Önerilen eşik yürürlüktekiyle aynı."; return; }
      if (esikGerekce.trim().length < 15) { $("#esik-hata").textContent = "Gerekçe en az 15 karakter olmalı."; return; }
      const id = "ESK-" + (101 + S.get().kayitlar.filter(x => x.tur === "Eşik değişikliği önerildi").length);
      S.set({ esikTalebi: { id, eski: mevcut, yeni: esikSecim, gerekce: esikGerekce.trim(), zaman: SIM } });
      S.logla("Eşik değişikliği önerildi", `${id}: ${yuzde(mevcut)} → ${yuzde(esikSecim)} · etki raporu Klinik Direktör onayına gönderildi`);
      toast(`Etki raporu ${id} oluşturuldu ve onaya gönderildi.`);
      yonlendir();
    });
    const red = $("#esik-reddet");
    if (red) red.addEventListener("click", () => {
      const t = S.get().esikTalebi;
      S.set({ esikTalebi: null });
      S.logla("Eşik önerisi reddedildi", `${t.id}: ${yuzde(t.eski)} → ${yuzde(t.yeni)} · Klinik Direktör`);
      toast(`${t.id} reddedildi; eşik değişmedi.`);
      esikSecim = null; yonlendir();
    });
    const onay = $("#esik-onayla");
    if (onay) onay.addEventListener("click", () => {
      const st = S.get(), t = st.esikTalebi;
      const ref = ($("#kd-ref") || {}).value || "";
      if (!$("#kd-okudu") || !$("#kd-okudu").checked || ref.trim().length < 5) { $("#kd-esik-hata").textContent = "Etki raporunu okuduğunuzu işaretleyin ve onay referansını yazın."; return; }
      const eksikOlcut = olcutler(etkiBul(t.yeni)).filter(c => !c.ok).map(c => c.ad);
      S.set({
        esik: t.yeni, esikTalebi: null,
        esikGecmisi: st.esikGecmisi.concat([{ tarih: SIM.slice(0, 10), surum: "v1.0", degisiklik: `Bildirim eşiği ${yuzde(t.eski)} → ${yuzde(t.yeni)} (etki raporu ${t.id})${eksikOlcut.length ? " · sağlanmayan ölçüt: " + eksikOlcut.join("; ") : ""}`, onay: "Klinik Direktör · " + ref.trim() }]),
      });
      S.logla("Eşik değiştirildi", `${t.id}: ${yuzde(t.eski)} → ${yuzde(t.yeni)} · KD onayı: ${ref.trim()}`);
      toast(`Yeni eşik ${yuzde(t.yeni)} yürürlükte. Pano ve bildirimler bu eşiği kullanıyor.`);
      esikSecim = null; esikGerekce = ""; yonlendir();
    });
  }

  // =====================================================================
  // EKRAN 6 — Hasta ve yakını bilgilendirme (aydınlatma) + başvuru
  // =====================================================================
  function hastaBilgi() {
    return `
      <div class="page-head"><div><h1>Serviste kullanılan erken uyarı sistemi hakkında</h1>
        <p class="muted">Hastalarımız ve yakınları için sade dille bilgilendirme · Yıldız Sağlık Grubu</p></div>
        <button class="btn yazdirma" id="b-yazdir">Yazdır</button></div>
      <div class="grid g2">
        <div class="card stack">
          <div><h2>Bu sistem nedir?</h2><p>Bu serviste, hemşirelerimizin hangi hastaya önce bakması gerektiğini fark etmesine yardım eden bir bilgisayar sistemi kullanılıyor. Sistem ateş, nabız, tansiyon gibi ölçümlere bakarak durumu kötüleşebilecek hastaları önceden işaretlemeye çalışır.</p></div>
          <div><h2>Kararı kim veriyor?</h2><p><strong>Kararı her zaman sizi tedavi eden ekip verir.</strong> Sistem yalnızca bir hatırlatma yapar. Hemşire ya da hekim sistemin önerisine katılmayabilir; bu durumda kendi değerlendirmesi geçerlidir.</p></div>
          <div><h2>Hangi bilgileriniz kullanılıyor?</h2>
            <ul><li>Yaşınız ve yatış nedeniniz</li><li>Ateş, nabız, tansiyon, solunum, oksijen ölçümleri</li><li>Bazı kan tahlili sonuçları</li></ul>
            <p><strong>Kullanılmayanlar:</strong> hemşire notları, yakınlarınızın adı ve telefonu, sigorta türünüz, adresiniz.</p></div>
          <div><h2>Neden kullanılıyor?</h2><p>Bu bilgiler zaten tedaviniz için toplanıyor. Erken uyarı amacıyla kullanımı, tedavi ve bakım hizmetinin yürütülmesi kapsamındadır. Sistemi geliştirmek için ise yalnızca kimliğiniz gizlenmiş geçmiş kayıtlar, etik kurul onayıyla kullanılır. Bilgileriniz hastanemizin kendi veri merkezinde kalır, yurt dışına aktarılmaz.</p></div>
          <div><h2>Sınırları</h2><p>Sistem hata yapabilir: bazen gereksiz uyarı verir, bazen bir değişikliği kaçırabilir. Bu yüzden hemşirelerimiz sizi olağan aralıklarla izlemeye devam eder. 18 yaş altı, gebe ve palyatif bakım hastalarında sistem kullanılmaz.</p></div>
        </div>
        <div class="stack">
          <div class="card"><h2>Haklarınız</h2>
            <p class="small">Kişisel Verilerin Korunması Kanunu'nun 11. maddesi kapsamında; hakkınızda veri işlenip işlenmediğini öğrenme, sistemin sizin için ne gösterdiğini sorma, yanlış bilginin düzeltilmesini isteme ve itiraz etme hakkınız vardır. Başvurularınız <strong>en geç 30 gün içinde</strong> yanıtlanır.</p>
            <p class="small">Durumunuzla ilgili bir endişeniz varsa beklemeden servis hemşiresine söyleyin. Bu form acil durumlar için değildir.</p>
          </div>
          <div class="card yazdirma"><h2>Başvuru formu</h2>
            <div class="callout warn small">Prototip: gerçek ad, T.C. kimlik numarası ya da sağlık bilgisi yazmayın.</div>
            <label class="field" for="b-tur">Başvuru konusu</label>
            <select id="b-tur"><option>Sistemin benim / yakınım için ne gösterdiğini öğrenmek istiyorum</option><option>Bir bilginin yanlış olduğunu düşünüyorum</option><option>Bilgilerimin bu amaçla kullanılmasına itiraz ediyorum</option><option>Diğer</option></select>
            <label class="field" for="b-acik">Açıklama</label><textarea id="b-acik" placeholder="Kısaca yazın"></textarea>
            <div class="err" id="b-hata"></div>
            <div class="row" style="margin-top:.6rem"><button class="btn primary" id="b-gonder">Başvuruyu gönder</button><span class="small muted">KVKK irtibat kişisine iletilir.</span></div>
            <div id="b-sonuc"></div>
          </div>
          <div class="card"><h3>Veri sorumlusu</h3><p class="small">Yıldız Sağlık Grubu (kurgusal) · KVKK irtibat kişisi: kvkk@yildizsaglik.example · Hasta hakları birimi, giriş kat.</p></div>
        </div>
      </div>`;
  }
  function hastaBilgiBagla() {
    $("#b-yazdir").addEventListener("click", () => window.print());
    $("#b-gonder").addEventListener("click", () => {
      const t = $("#b-acik").value.trim();
      if (t.length < 10) { $("#b-hata").textContent = "Lütfen en az 10 karakterlik bir açıklama yazın."; return; }
      const st = S.get();
      const id = "KB-" + (32 + st.itirazlar.filter(i => i.id.startsWith("KB")).length);
      st.itirazlar.unshift({ id, tur: "KVKK m.11 başvurusu", kaynak: "Hasta / yakını", servis: D.servis.kod, hasta: "—", aciklama: $("#b-tur").value + ": " + t, kime: "KVKK irtibat kişisi", durum: "Açık · yasal süre 30 gün", sla: "30 gün", zaman: SIM });
      S.kaydet();
      S.logla("KVKK başvurusu", `${id} alındı`, { rol: "Hasta / yakını", kisi: "—" });
      $("#b-sonuc").innerHTML = `<div class="callout info" style="margin-top:.6rem">Başvurunuz alındı. Başvuru numaranız <strong>${id}</strong>. En geç 30 gün içinde size dönüş yapılacaktır.</div>`;
      $("#b-acik").value = "";
    });
  }

  // =====================================================================
  // EKRAN 7 — Model kartı ve şeffaflık
  // =====================================================================
  function akisRozeti(ad) {
    const k = S.get().kesinti;
    return !k || k.kaynak !== ad ? '<span class="badge low">● akıyor</span>' : `<span class="badge ${k.dk >= 60 ? "high" : "mid"}">${k.dk >= 60 ? "▲" : "◆"} ${k.dk} dk veri yok</span>`;
  }
  function modelKarti() {
    const sonVital = D.hastalar.flatMap(h => h.vitals).map(v => v.giris).sort().pop();
    const sonLab = D.hastalar.flatMap(h => h.labs).map(l => l.olcum).sort().pop();
    const dkFark = iso => (new Date(SIM) - new Date(iso)) / 60000;
    const alanlar = [
      ["Amaç", "Yetişkin servis hastalarında önümüzdeki 12 saatte klinik kötüleşme olasılığını tahmin ederek hemşirenin değerlendirme önceliğini desteklemek."],
      ["Kullanıcılar", "Servis hemşireleri (birincil), servis ve nöbetçi hekimler (ikincil)."],
      ["Model türü", "Açıklanabilir artırmalı model (EBM): her bulgunun katkısı kesin hesaplanır ve toplanır. Bu prototipte aynı yapı sabit kurallarla taklit edilmiştir."],
      ["Girdiler", "5 vital bulgu, oksijen desteği, AVPU, laboratuvar (laktat, kreatinin, lökosit), yaş, 6 saatlik solunum ve tansiyon eğilimi."],
      ["Bilerek kullanılmayanlar", "Hemşire serbest metin notları, yoğun bakım monitör verisi, ölçüm sıklığı, laboratuvar testinin istenmiş olması, sigorta türü, hastane kimliği."],
      ["Kabul ölçütleri", "AUROC ≥ 0,80; eşikte PPV ≥ %20 ve duyarlılık ≥ %60; aynı alarm oranında NEWS2'den ≥ 5 puan yüksek duyarlılık; tüm alt gruplarda fark ≤ 5 puan."],
      ["Kullanım dışı", "18 yaş altı ve gebe hastalar; yoğun bakım ve acil servis; doğrulanmamış hastaneler; tanı veya triyaj; yatak tahsisi; personel performans değerlendirmesi; sigorta kararları."],
      ["Sınırlamalar", "Etiket yatak doluluğundan etkilenir; nabız oksimetresi kaynaklı ten rengi yanlılığı ölçülemez; 6 saatten eski veride skor yok; canlıda tedavi paradoksu etiketleri bozar."],
      ["Sahiplik", "Model sahibi: Klinik Direktör · Teknik sorumlu: veri bilimi ekip lideri · Onay: Klinik Kurul."],
    ];
    return `
      <div class="page-head"><div><h1>Model kartı · Nöbetçi Risk Modeli v1.0</h1><p class="muted">Denetçiler, kurul üyeleri ve merak eden her kullanıcı için tek sayfalık özet</p></div></div>
      <div class="split">
        <div class="card"><table><tbody>${alanlar.map(([a, b]) => `<tr><th style="width:150px;text-transform:none;letter-spacing:0;font-size:.85rem">${a}</th><td class="small">${b}</td></tr>`).join("")}</tbody></table></div>
        <div class="stack">
          <div class="card"><h2>Veri kaynakları ve tazelik</h2>
            <div class="table-wrap"><table><thead><tr><th>Kaynak</th><th>Son veri</th><th>Hizmet düzeyi</th><th>Durum</th></tr></thead><tbody>
              <tr><td>Hemşire bilgi sistemi (vital)</td><td class="num">${saat(sonVital)} (${sure(dkFark(sonVital))} önce)</td><td class="small">≤ 15 dk içinde gümüş katmanda</td><td>${akisRozeti("Hemşire bilgi sistemi (vital)")}</td></tr>
              <tr><td>Laboratuvar (H1-LIS)</td><td class="num">${saat(sonLab)} (${sure(dkFark(sonLab))} önce)</td><td class="small">≤ 15 dk</td><td>${akisRozeti("Laboratuvar (H1-LIS)")}</td></tr>
              <tr><td>HBYS (ADT, transfer)</td><td class="num">${saat(SIM)}</td><td class="small">etiket gecikmesi ≤ 2 sa</td><td>${akisRozeti("HBYS (ADT, transfer)")}</td></tr>
              <tr><td>MDM çapraz tablo</td><td class="num">13.10.2027</td><td class="small">günlük</td><td><span class="badge low">● güncel</span></td></tr>
            </tbody></table></div>
            <p class="small muted">Veri akışı 30 dakika kesilirse tüm ekranlarda uyarı çıkar; 60 dakikada sistem güvenli moda geçer.</p>
          </div>
          <div class="card"><h2>Eşik ve sürüm geçmişi</h2>
            <div class="table-wrap"><table><thead><tr><th>Tarih</th><th>Sürüm</th><th>Değişiklik</th><th>Onay</th></tr></thead><tbody>
            ${D.izleme.esik_gecmisi.concat(S.get().esikGecmisi).map(e => `<tr><td class="num">${esc(e.tarih)}</td><td>${esc(e.surum)}</td><td class="small">${esc(e.degisiklik)}</td><td class="small">${esc(e.onay)}</td></tr>`).join("")}
            </tbody></table></div>
          </div>
          <div class="card"><h2>Prototip notu</h2><p class="small">Bu prototipteki skor, eğitilmiş bir model değil; <kbd>js/model.js</kbd> dosyasında açıkça yazılmış puan kurallarıdır. Tüm hasta verileri <kbd>scripts/sentetik_veri_uret.py</kbd> ile üretilmiştir.</p></div>
        </div>
      </div>`;
  }

  // =====================================================================
  // EKRAN 8 — Denetim kaydı
  // =====================================================================
  let bireyselAcik = false;
  function kayitlar() {
    const st = S.get();
    const ozet = {};
    st.kayitlar.filter(k => k.tur === "Uyarı yanıtı").forEach(k => {
      const t = k.detay.split(":")[0];
      ozet[t] = (ozet[t] || 0) + 1;
    });
    return `
      <div class="page-head"><div><h1>Denetim kaydı</h1>
        <p class="muted">Her görüntüleme, yanıt, güvenli mod ve itiraz işlemi değiştirilemez biçimde kaydedilir (AB 2024/1689, Madde 12). Hastalar yalnızca takma kimlikle görünür.</p></div>
        <div>${bireyselAcik ? `<span class="badge mid">Bireysel görünüm açık · bu erişim de kaydedildi</span>` : `<button class="btn" id="bireysel">Bireysel görünüm (olay incelemesi)</button>`}</div>
      </div>
      <div class="grid g4" style="margin-bottom:1rem">
        <div class="card kpi"><div class="label">Toplam kayıt</div><div class="value">${st.kayitlar.length}</div></div>
        <div class="card kpi"><div class="label">Acil erişim (break-glass)</div><div class="value">${st.kayitlar.filter(k => k.tur === "Acil erişim (break-glass)").length}</div><div class="sub">her biri ertesi gün KVKK irtibat kişisine raporlanır</div></div>
        <div class="card kpi"><div class="label">Uyarı yanıtları (servis düzeyi)</div><div class="small">${Object.entries(ozet).map(([k, v]) => `${esc(k)}: <strong>${v}</strong>`).join("<br>") || "—"}</div></div>
        <div class="card"><div class="small"><strong>Kayıt politikası:</strong> Kişi kimlikleri varsayılan olarak gizlidir. Yalnızca bir hasta güvenliği olayının incelenmesinde, olay numarası ve gerekçeyle açılır (Bölüm 5).</div></div>
      </div>
      <div class="card" style="margin-bottom:1rem">
        <div class="row kayit-filtre">
          <label>Kayıtlarda ara<input type="text" id="kayit-ara" placeholder="Yatak 3, takma kimlik, rol…" autocomplete="off"></label>
          <label>Olay türü<select id="kayit-tur"><option value="">Tüm olaylar</option>
            ${[...new Set(st.kayitlar.map(k => k.tur))].sort((a, b) => a.localeCompare(b, "tr")).map(t => `<option>${esc(t)}</option>`).join("")}</select></label>
          <button type="button" class="btn" id="kayit-temizle">Temizle</button>
        </div>
        <p class="small muted" role="status" id="kayit-sayac" style="margin:.6rem 0 0"></p>
      </div>
      <div class="card" style="padding:0"><div class="table-wrap"><table id="kayit-tablo">
        <thead><tr><th>Kayıt</th><th>Zaman</th><th>Olay</th><th>Hasta (takma)</th><th>Rol</th><th>Kişi</th><th>Ayrıntı</th></tr></thead>
        <tbody>${st.kayitlar.map(k => `<tr><td class="small">${esc(k.id)}</td><td class="num small">${tarihSaat(k.zaman)}</td><td>${esc(k.tur)}</td><td class="small"><kbd>${esc(k.hasta)}</kbd></td><td class="small">${esc(k.rol)}</td><td class="small">${bireyselAcik || k.rol === "Sistem" ? esc(k.kisi) : '<span class="muted">gizli</span>'}</td><td class="small">${esc(k.detay)}</td></tr>`).join("")}</tbody>
      </table></div></div>`;
  }
  function kayitlarBagla() {
    const ara = $("#kayit-ara"), tur = $("#kayit-tur");
    const satirlar = [...document.querySelectorAll("#kayit-tablo tbody tr")];
    const kucuk = s => s.toLocaleLowerCase("tr");
    // Arama yalnızca ekranda görünen metne bakar: gizli kişi kimliği aramayla bulunamaz.
    function suz() {
      const aranan = kucuk(ara.value.trim());
      satirlar.forEach(tr => {
        tr.hidden = !((!tur.value || tr.cells[2].textContent === tur.value)
          && [...tr.cells].some(td => kucuk(td.textContent).includes(aranan)));
      });
      const n = satirlar.filter(tr => !tr.hidden).length;
      $("#kayit-sayac").textContent = n ? `${n} / ${satirlar.length} kayıt gösteriliyor` : "Eşleşen kayıt yok. Aramayı veya olay türünü değiştirin.";
    }
    ara.addEventListener("input", suz);
    tur.addEventListener("change", suz);
    $("#kayit-temizle").addEventListener("click", () => { ara.value = ""; tur.value = ""; suz(); ara.focus(); });
    suz();
    const b = $("#bireysel");
    if (b) b.addEventListener("click", () => modal(`
      <h2>Bireysel görünümü aç</h2>
      <p class="small">Kişi kimlikleri yalnızca bir hasta güvenliği olayının incelenmesi için açılabilir. Bu erişim de denetim kaydına yazılır ve KVKK irtibat kişisine raporlanır.</p>
      <label class="field" for="o-no">Olay numarası</label><input type="text" id="o-no" placeholder="ör. S1-0421">
      <label class="field" for="o-g">Gerekçe</label><textarea id="o-g"></textarea>
      <div class="err" id="o-hata"></div>
      <div class="row" style="justify-content:flex-end;margin-top:.8rem"><button class="btn" data-kapat>Vazgeç</button><button class="btn primary" id="o-tamam">Aç</button></div>`, (el, kapat) => {
      el.querySelector("#o-tamam").addEventListener("click", () => {
        const no = el.querySelector("#o-no").value.trim(), g = el.querySelector("#o-g").value.trim();
        if (!/^S[123]-\d+/.test(no) || g.length < 10) { el.querySelector("#o-hata").textContent = "Geçerli bir olay numarası (S1-…, S2-…, S3-…) ve en az 10 karakterlik gerekçe gerekir."; return; }
        bireyselAcik = true;
        S.logla("Bireysel kayıt erişimi", `${no}: ${g}`);
        kapat(); yonlendir();
      });
    }));
  }

  // ---------- Erişim yok (ekran düzeyi, role göre) ----------
  function erisimYok(rota) {
    const st = S.get();
    return `<div class="card" style="max-width:640px">
      <h1>Bu ekrana erişiminiz yok</h1>
      <p>${esc(S.ROLLER[st.rol].ad)} rolü "${esc(rota)}" ekranını göremez.</p>
      <div class="callout neutral small">Ekran düzeyinde erişim role göre belirlenir: örneğin kalite yöneticisi hasta düzeyinde veri görmez, hekim mobil bildirim almaz. Hasta düzeyinde ise rol yetmez; servis ataması, vardiya ve tedavi ilişkisi de kontrol edilir (ABAC, Yönetişim Dosyası Bölüm 6).</div>
      <div class="row" style="margin-top:.8rem"><a class="btn" href="#/">Rol seçimine dön</a></div></div>`;
  }

  // ---------- Hasta düzeyinde erişim (ABAC, Bölüm 6) ----------
  // Prototipteki kullanıcıların öznitelikleri. Gerçekte personel–vardiya ana verisinden gelir (Bölüm 2).
  const ATAMA = {
    hemsire: { servisler: [D.servis.kod], vardiya: [8, 20], vardiyaAd: "gündüz, 08:00–20:00" },
    hekim: { nobetServisleri: ["H1-DAH-03", "H1-DAH-04"] },
  };
  function erisimKontrol(h) {
    const st = S.get();
    const saatSim = parseInt(SIM.slice(11, 13), 10);
    const kurallar = [];
    if (st.rol === "hemsire") {
      kurallar.push({ ad: "Rol: hemşire", ok: true });
      kurallar.push({ ad: `Hastanın servisi (${h.servis}) bugünkü servis atamanızla (${ATAMA.hemsire.servisler.join(", ")}) aynı`, ok: ATAMA.hemsire.servisler.includes(h.servis) });
      kurallar.push({ ad: `Vardiya saatleri içinde (${ATAMA.hemsire.vardiyaAd})`, ok: saatSim >= ATAMA.hemsire.vardiya[0] && saatSim < ATAMA.hemsire.vardiya[1] });
    } else if (st.rol === "hekim") {
      kurallar.push({ ad: "Rol: hekim", ok: true });
      kurallar.push({ ad: `Hastanın sorumlu hekimi ya da servisinin nöbetçi hekimisiniz (nöbet: ${ATAMA.hekim.nobetServisleri.join(", ")})`, ok: ATAMA.hekim.nobetServisleri.includes(h.servis) });
    } else {
      kurallar.push({ ad: "Rol hasta düzeyinde veri görebilir", ok: false });
    }
    const kurallaUygun = kurallar.every(k => k.ok);
    const acil = st.acilErisim[h.id] || null;
    return { izin: kurallaUygun || !!acil, kurallaUygun, acil, kurallar };
  }
  function abacRed(h, e) {
    return `<div class="card" style="max-width:760px">
      <a href="#/pano" class="small">← Servis panosu</a>
      <h1>Bu hastanın verisine erişiminiz yok</h1>
      <p class="muted">${esc(h.servis)} · Yatak ${h.yatak} · ${esc(basHarf(h))}</p>
      <p class="small">Bir hastanın skorunu görmek role değil, o hastayla tedavi ilişkinize bağlıdır (ABAC, Bölüm 6). Kontrol edilen kurallar:</p>
      <div class="table-wrap"><table><thead><tr><th>Kural</th><th>Sonuç</th></tr></thead><tbody>
        ${e.kurallar.map(k => `<tr><td class="small">${esc(k.ad)}</td><td>${k.ok ? '<span class="badge low">● sağlanıyor</span>' : '<span class="badge high">▲ sağlanmıyor</span>'}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="small muted" style="margin-top:.5rem">Bu ret de denetim kaydına yazıldı.</p>
      <h2 style="margin-top:1rem">Acil erişim (break-glass)</h2>
      <p class="small">Hasta güvenliği gerektiriyorsa (ör. mola devri, komşu serviste acil çağrı) gerekçe yazarak erişimi açabilirsiniz. Her acil erişim değiştirilemez kayda yazılır ve <strong>ertesi gün KVKK irtibat kişisine otomatik raporlanır</strong>. Erişim vardiya sonunda kendiliğinden kapanır.</p>
      <label class="field" for="bg-neden">Neden</label>
      <select id="bg-neden"><option value="">Neden seçin…</option><option>Mola / vardiya devri: hastaya geçici olarak ben bakıyorum</option><option>Komşu serviste acil çağrı / hızlı yanıt</option><option>Diğer</option></select>
      <label class="field" for="bg-aciklama">Açıklama</label>
      <textarea id="bg-aciklama" placeholder="ör. DAH-04 sorumlu hemşiresi molada; hasta yakını nefes darlığı bildirdi"></textarea>
      <label class="small" style="display:block;margin-top:.5rem"><input type="checkbox" id="bg-onay"> Bu erişimin kaydedileceğini ve KVKK irtibat kişisine raporlanacağını biliyorum.</label>
      <div class="err" id="bg-hata"></div>
      <div class="row" style="justify-content:flex-end;margin-top:.8rem"><a class="btn" href="#/pano">Panoya dön</a><button class="btn danger" id="bg-ac">Acil erişimi aç</button></div>
    </div>`;
  }
  function abacRedBagla(h) {
    $("#bg-ac").addEventListener("click", () => {
      const neden = $("#bg-neden").value, aciklama = $("#bg-aciklama").value.trim();
      if (!neden || aciklama.length < 15 || !$("#bg-onay").checked) { $("#bg-hata").textContent = "Neden seçin, en az 15 karakterlik açıklama yazın ve kayıt onayını işaretleyin."; return; }
      const log = S.logla("Acil erişim (break-glass)", `${h.servis} Yatak ${h.yatak} · ${neden}: ${aciklama} · KVKK irtibat kişisine ertesi gün raporlanacak`, { hasta: h.takma_id, servis: h.servis, kvkkRaporu: true });
      const st = S.get();
      st.acilErisim[h.id] = { zaman: SIM, neden, aciklama, log: log.id };
      S.kaydet();
      toast(`Acil erişim açıldı (${log.id}). KVKK irtibat kişisine raporlanacak.`);
      yonlendir();
    });
  }

  // ---------- Yönlendirici ----------
  function yonlendir() {
    const [rota = "", param] = location.hash.replace(/^#\/?/, "").split("/");
    const st = S.get();
    if (rota !== "bildirim") telefonAdimi = telefonAdimi === "kilit" ? "kilit" : telefonAdimi;
    if (!st.rol && rota !== "" && rota !== "hasta-bilgi") { location.hash = "#/"; return; }
    ustCubuk(rota);
    const app = $("#app");
    if (rota === "") { app.innerHTML = giris(); girisBagla(); return; }
    if (st.rol && !S.ROLLER[st.rol].rotalar.includes(rota)) { app.innerHTML = erisimYok(rota); S.logla("Erişim reddedildi", `"${rota}" ekranı`); return; }
    // Model kartı, bilgilendirme penceresinin kendi bağlantısıdır: onay beklenmeden açılır,
    // yoksa pencere aynı sayfada yeniden açılıp kullanıcıyı döngüye sokar.
    if ((st.rol === "hemsire" || st.rol === "hekim") && !st.ydBildirimiGoruldu[st.rol] && rota !== "model-karti") {
      app.innerHTML = ""; sistemBildirimi(st.rol, yonlendir); return;
    }
    const ekranlar = {
      "veri-kalitesi": [kalitePaneli, kaliteBagla],
      "veri-sozlugu": [window.Sozluk.ekran, window.Sozluk.bagla],
      pano: [pano, panoBagla], hasta: [hastaEkrani, hastaBagla], bildirim: [bildirim, bildirimBagla],
      itiraz: [itiraz, itirazBagla], izleme: [izleme, izlemeBagla], esik: [esikEkrani, esikBagla], "hasta-bilgi": [hastaBilgi, hastaBilgiBagla],
      "model-karti": [modelKarti, null], kayitlar: [kayitlar, kayitlarBagla],
    };
    const e = ekranlar[rota];
    if (!e) { app.innerHTML = `<div class="card"><h1>Sayfa bulunamadı</h1><a href="#/">Başa dön</a></div>`; return; }
    // Hasta düzeyindeki ekranlarda ABAC kontrolü: rol yetmez, tedavi ilişkisi de gerekir.
    if ((rota === "hasta" || rota === "bildirim") && param) {
      const h = hastaBul(param);
      if (h) {
        const k = erisimKontrol(h);
        if (!k.izin) {
          app.innerHTML = abacRed(h, k); abacRedBagla(h);
          S.logla("Erişim reddedildi (ABAC)", `${h.servis} Yatak ${h.yatak}: ${k.kurallar.filter(x => !x.ok).map(x => x.ad).join("; ")}`, { hasta: h.takma_id, servis: h.servis });
          window.scrollTo(0, 0);
          return;
        }
      }
    }
    app.innerHTML = e[0](param);
    if (e[1]) e[1](param);
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", () => {
    if (!location.hash.startsWith("#/bildirim")) telefonAdimi = "kilit";
    yonlendir();
  });
  yonlendir();
})();
