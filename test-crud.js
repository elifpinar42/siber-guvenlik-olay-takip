// Gerçek MongoDB üzerinde CRUD doğrulaması:  npm run test-crud
// Ayrı bir veritabanı kullanır ("siberguvenlik_test"), kendi kayıtlarını sonunda siler.
// Asıl veritabanındaki kayıtlara ve sayaca dokunmaz.
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const olayRoutes = require("./routes/olaylar");

const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/siberguvenlikdb";
const sonuclar = [];

function kontrol(ad, kosul, detay = "") {
  sonuclar.push(kosul);
  console.log(`${kosul ? "[GEÇTİ]" : "[KALDI]"} ${ad}${detay ? "  -> " + detay : ""}`);
}

// Test veritabanındaki tüm kayıtları siler (veritabanını silmez; Atlas'ta yetki sorunu çıkarmasın diye).
async function temizle() {
  const koleksiyonlar = await mongoose.connection.db.collections();
  for (const k of koleksiyonlar) await k.deleteMany({});
}

async function main() {
  console.log("MongoDB'ye bağlanılıyor (test veritabanı: siberguvenlik_test)...");
  await mongoose.connect(URI, { dbName: "siberguvenlik_test", serverSelectionTimeoutMS: 8000 });
  await temizle(); // test veritabanını temiz başlat (numara sayacı da sıfırlanır)
  console.log("Bağlantı kuruldu.\n");

  const app = express();
  app.use(express.json());
  app.use("/api/olaylar", olayRoutes);
  const sunucu = app.listen(0);
  const taban = `http://127.0.0.1:${sunucu.address().port}/api/olaylar`;
  const istek = async (yontem, yol, govde) => {
    const r = await fetch(taban + yol, {
      method: yontem,
      headers: { "Content-Type": "application/json" },
      body: govde ? JSON.stringify(govde) : undefined,
    });
    return { durum: r.status, veri: await r.json() };
  };

  const ornek = {
    baslik: "Test: yetkisiz erişim",
    tur: "Yetkisiz erişim",
    risk: "Kritik",
    cihaz: "SRV-TEST-01",
    aciklama: "Otomatik test kaydı",
    tarih: "2026-12-01",
  };

  // CREATE
  const c1 = await istek("POST", "", ornek);
  kontrol("CREATE: kayıt eklendi (201)", c1.durum === 201, `olayNo=${c1.veri.olayNo}`);
  kontrol("CREATE: olay numarası OLY-0001", c1.veri.olayNo === "OLY-0001");
  kontrol("CREATE: varsayılan durum 'Yeni'", c1.veri.durum === "Yeni");
  const c2 = await istek("POST", "", { ...ornek, baslik: "Test: phishing", tur: "Kimlik avı (Phishing)", risk: "Orta" });
  kontrol("CREATE: ikinci kayıt OLY-0002 numarası aldı", c2.veri.olayNo === "OLY-0002");
  const gecersiz = await istek("POST", "", { ...ornek, baslik: "  " });
  kontrol("CREATE: boş başlık reddedildi (400)", gecersiz.durum === 400, gecersiz.veri.hata);
  const gecersizTur = await istek("POST", "", { ...ornek, tur: "Hack" });
  kontrol("CREATE: geçersiz tür reddedildi (400)", gecersizTur.durum === 400, gecersizTur.veri.hata);

  // READ
  const liste = await istek("GET", "");
  kontrol("READ: liste 2 kayıt döndürdü", liste.durum === 200 && liste.veri.length === 2);
  const tek = await istek("GET", "/" + c1.veri._id);
  kontrol("READ: tek kayıt id ile okundu", tek.durum === 200 && tek.veri.baslik === ornek.baslik);
  const filtreli = await istek("GET", "?risk=Kritik");
  kontrol("READ: risk filtresi (Kritik) 1 kayıt", filtreli.veri.length === 1);
  const arama = await istek("GET", "?q=phishing");
  kontrol("READ: arama ('phishing') 1 kayıt", arama.veri.length === 1);
  const yok = await istek("GET", "/" + "f".repeat(24));
  kontrol("READ: olmayan id 404", yok.durum === 404);
  const badId = await istek("GET", "/abc");
  kontrol("READ: geçersiz id 400", badId.durum === 400);

  // UPDATE
  const g = await istek("PUT", "/" + c1.veri._id, { durum: "İnceleniyor", risk: "Yüksek", olayNo: "HACK-1" });
  kontrol("UPDATE: durum ve risk güncellendi (200)", g.durum === 200 && g.veri.durum === "İnceleniyor" && g.veri.risk === "Yüksek");
  kontrol("UPDATE: olayNo istemciden değiştirilemedi", g.veri.olayNo === "OLY-0001");
  const dogrulama = await istek("GET", "/" + c1.veri._id);
  kontrol("UPDATE: değişiklik veritabanında kalıcı", dogrulama.veri.durum === "İnceleniyor");
  const gGecersiz = await istek("PUT", "/" + c1.veri._id, { risk: "Acil" });
  kontrol("UPDATE: geçersiz risk reddedildi (400)", gGecersiz.durum === 400);

  // DELETE
  const s = await istek("DELETE", "/" + c1.veri._id);
  kontrol("DELETE: kayıt silindi (200)", s.durum === 200);
  const tekrar = await istek("DELETE", "/" + c1.veri._id);
  kontrol("DELETE: silinen kayıt tekrar silinemez (404)", tekrar.durum === 404);
  const kalan = await istek("GET", "");
  kontrol("DELETE: listede 1 kayıt kaldı", kalan.veri.length === 1);

  // NUMARALAMA: silinen numara tekrar kullanılmamalı, sayaç ilerlemeye devam etmeli
  const c3 = await istek("POST", "", { ...ornek, baslik: "Test: zararlı yazılım", tur: "Zararlı yazılım", risk: "Düşük" });
  kontrol("NUMARA: silinen OLY-0001 yeniden kullanılmadı, sıradaki OLY-0003", c3.veri.olayNo === "OLY-0003", `olayNo=${c3.veri.olayNo}`);

  // KALICILIK: bağlantıyı kapatıp yeniden aç (sayfa yenileme / sunucu yeniden başlatma benzeri)
  await mongoose.disconnect();
  await mongoose.connect(URI, { dbName: "siberguvenlik_test", serverSelectionTimeoutMS: 8000 });
  const yenidenListe = await istek("GET", "");
  const numaralar = yenidenListe.veri.map((o) => o.olayNo).sort().join(",");
  kontrol("KALICILIK: bağlantı yenilenince kayıtlar duruyor (OLY-0002, OLY-0003)", numaralar === "OLY-0002,OLY-0003", numaralar);

  sunucu.close();
  await temizle(); // test verisini temizle
  await mongoose.disconnect();

  const gecen = sonuclar.filter(Boolean).length;
  console.log(`\nSonuç: ${gecen}/${sonuclar.length} kontrol geçti.`);
  process.exit(gecen === sonuclar.length ? 0 : 1);
}

main().catch(async (err) => {
  console.error("\nTest çalıştırılamadı:", err.message);
  console.error("MongoDB çalışıyor mu ve .env içindeki MONGODB_URI doğru mu?");
  process.exit(2);
});
