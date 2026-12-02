"use strict";
const API = "/api/olaylar";
const $ = (id) => document.getElementById(id);

let duzenlenenId = null;
let silinecekId = null;
let secenekler = { turler: [], riskler: [], durumlar: [] };

// Güvenlik: sunucudan gelen metinler hiçbir yerde innerHTML ile basılmaz, yalnızca textContent kullanılır.
function el(etiket, metin, sinif) {
  const e = document.createElement(etiket);
  if (metin !== undefined) e.textContent = metin;
  if (sinif) e.className = sinif;
  return e;
}

function tarihYaz(iso) {
  return new Date(iso).toLocaleDateString("tr-TR");
}

function secenekDoldur(select, liste, bosMetin) {
  select.replaceChildren();
  if (bosMetin !== undefined) select.appendChild(new Option(bosMetin, ""));
  for (const d of liste) select.appendChild(new Option(d, d));
}

async function api(yol, ayar) {
  const yanit = await fetch(API + yol, ayar);
  const veri = await yanit.json().catch(() => ({}));
  if (!yanit.ok) throw new Error(veri.hata || "İşlem başarısız");
  return veri;
}

function rozet(metin, onEk) {
  return el("span", metin, `rozet ${onEk}-${metin}`);
}

function istatistik(olaylar) {
  $("sToplam").textContent = olaylar.length;
  $("sKritik").textContent = olaylar.filter((o) => o.risk === "Kritik" && o.durum !== "Çözüldü").length;
  $("sAcik").textContent = olaylar.filter((o) => o.durum !== "Çözüldü").length;
  $("sCozuldu").textContent = olaylar.filter((o) => o.durum === "Çözüldü").length;
}

async function yukle() {
  const p = new URLSearchParams();
  if ($("arama").value.trim()) p.set("q", $("arama").value.trim());
  if ($("fRisk").value) p.set("risk", $("fRisk").value);
  if ($("fDurum").value) p.set("durum", $("fDurum").value);
  if ($("fTur").value) p.set("tur", $("fTur").value);

  const olaylar = await api("?" + p.toString());
  // İstatistikler filtreden bağımsız toplam durumu göstersin
  istatistik(p.toString() ? await api("") : olaylar);

  const govde = $("govde");
  govde.replaceChildren();
  $("bos").hidden = olaylar.length > 0;

  for (const o of olaylar) {
    const tr = document.createElement("tr");
    tr.append(
      el("td", o.olayNo, "no"),
      el("td", o.baslik),
      el("td", o.tur),
      (() => { const td = el("td"); td.appendChild(rozet(o.risk, "risk")); return td; })(),
      el("td", o.cihaz),
      el("td", tarihYaz(o.tarih)),
      (() => { const td = el("td"); td.appendChild(rozet(o.durum, "durum")); return td; })()
    );
    const islem = el("td", undefined, "islem");
    const gor = el("button", "Görüntüle", "btn kucuk");
    gor.onclick = () => detayAc(o);
    const duz = el("button", "Düzenle", "btn kucuk");
    duz.onclick = () => formAc(o);
    const sil = el("button", "Sil", "btn kucuk tehlike");
    sil.onclick = () => silAc(o);
    islem.append(gor, duz, sil);
    tr.appendChild(islem);
    govde.appendChild(tr);
  }
}

function formAc(olay) {
  duzenlenenId = olay ? olay._id : null;
  $("formBaslik").textContent = olay ? `Olayı Düzenle (${olay.olayNo})` : "Yeni Olay";
  $("baslik").value = olay ? olay.baslik : "";
  $("tur").value = olay ? olay.tur : secenekler.turler[0];
  $("risk").value = olay ? olay.risk : secenekler.riskler[0];
  $("cihaz").value = olay ? olay.cihaz : "";
  $("tarih").value = (olay ? new Date(olay.tarih) : new Date()).toISOString().slice(0, 10);
  $("durum").value = olay ? olay.durum : "Yeni";
  $("aciklama").value = olay ? olay.aciklama : "";
  $("formHata").textContent = "";
  $("formDlg").showModal();
}

function detayAc(o) {
  const kap = $("detay");
  kap.replaceChildren(el("h2", `${o.olayNo} — ${o.baslik}`));
  const satirlar = [
    ["Olay türü", o.tur],
    ["Risk seviyesi", o.risk],
    ["Etkilenen cihaz", o.cihaz],
    ["Olay tarihi", tarihYaz(o.tarih)],
    ["Durum", o.durum],
    ["Kayıt tarihi", new Date(o.createdAt).toLocaleString("tr-TR")],
    ["Son güncelleme", new Date(o.updatedAt).toLocaleString("tr-TR")],
    ["Açıklama", o.aciklama || "—"],
  ];
  for (const [ad, deger] of satirlar) {
    const s = el("div", undefined, "detay-satir");
    s.append(el("span", ad), el("span", deger, ad === "Açıklama" ? "detay-aciklama" : ""));
    kap.appendChild(s);
  }
  $("detayDlg").showModal();
}

function silAc(o) {
  silinecekId = o._id;
  $("silMetin").textContent = `${o.olayNo} numaralı "${o.baslik}" kaydı kalıcı olarak silinecek. Emin misin?`;
  $("silDlg").showModal();
}

$("yeniBtn").onclick = () => formAc(null);
$("iptalBtn").onclick = () => $("formDlg").close();
$("detayKapat").onclick = () => $("detayDlg").close();
$("silIptal").onclick = () => $("silDlg").close();

$("form").onsubmit = async (e) => {
  e.preventDefault();
  const govde = {
    baslik: $("baslik").value,
    tur: $("tur").value,
    risk: $("risk").value,
    cihaz: $("cihaz").value,
    tarih: $("tarih").value,
    durum: $("durum").value,
    aciklama: $("aciklama").value,
  };
  try {
    await api(duzenlenenId ? "/" + duzenlenenId : "", {
      method: duzenlenenId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(govde),
    });
    $("formDlg").close();
    await yukle();
  } catch (err) {
    $("formHata").textContent = err.message;
  }
};

$("silOnay").onclick = async () => {
  try {
    await api("/" + silinecekId, { method: "DELETE" });
  } catch (err) {
    alert(err.message);
  }
  $("silDlg").close();
  await yukle();
};

let zamanlayici;
$("arama").oninput = () => { clearTimeout(zamanlayici); zamanlayici = setTimeout(yukle, 250); };
for (const id of ["fRisk", "fDurum", "fTur"]) $(id).onchange = yukle;

(async function basla() {
  secenekler = await api("/secenekler");
  secenekDoldur($("tur"), secenekler.turler);
  secenekDoldur($("risk"), secenekler.riskler);
  secenekDoldur($("durum"), secenekler.durumlar);
  secenekDoldur($("fTur"), secenekler.turler, "Tüm türler");
  secenekDoldur($("fRisk"), secenekler.riskler, "Tüm riskler");
  secenekDoldur($("fDurum"), secenekler.durumlar, "Tüm durumlar");
  await yukle();
})().catch((e) => { document.body.prepend(el("p", "Hata: " + e.message, "hata")); });
