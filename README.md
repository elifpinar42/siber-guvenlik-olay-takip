# Siber Güvenlik Olay Kayıt ve Takip Sistemi

Nesne Tabanlı Programlama dönem projesi. Teknolojiler: **Node.js, Express.js, MongoDB (Mongoose)**.
Siber güvenlik olaylarını kaydetmek, listelemek, güncellemek ve silmek için koyu temalı bir yönetim paneli.

---

## 1. Bu projeyi nasıl çalıştırırım? (başlangıç seviyesi)

### Gerekenler

1. **Node.js** (LTS sürümü): https://nodejs.org adresinden kur. Kurulumdan sonra bir terminal (PowerShell) aç ve `node -v` yaz; bir sürüm numarası görmelisin.
2. **MongoDB**: iki seçenekten birini seç.
   - **A) MongoDB Atlas (ücretsiz, kurulum yok, önerilir):** https://www.mongodb.com/cloud/atlas adresinde hesap aç, ücretsiz **M0** cluster oluştur. Sonra:
     - *Database Access* > kullanıcı ekle (kullanıcı adı ve şifre belirle).
     - *Network Access* > **Add IP Address** > kendi IP'ni ekle (test için "Allow access from anywhere" de olur).
     - *Database* > **Connect** > **Drivers** > bağlantı dizesini kopyala. `mongodb+srv://...` ile başlar. `<password>` yazan yere kendi şifreni yaz.
   - **B) Yerel MongoDB:** https://www.mongodb.com/try/download/community adresinden *MongoDB Community Server*'ı kur (Windows'ta "Install as a Service" seçili kalsın). Bağlantı dizesi: `mongodb://127.0.0.1:27017/siberguvenlikdb`

### Adım adım kurulum

Projenin klasöründe (ZIP'i çıkardıktan sonra `package.json` dosyasının olduğu klasör) bir terminal aç:

```
npm install
copy .env.example .env
```

Ardından `.env` dosyasını Not Defteri ile aç ve `MONGODB_URI=` satırını kendi bağlantı dizenle değiştir, kaydet. (`.env` dosyası gizli bilgi içerir, kimseyle paylaşma.)

### Çalıştırma

```
npm start
```

Terminalde `MongoDB bağlantısı kuruldu` ve `Sunucu: http://localhost:3000` yazıyorsa hazır. Tarayıcıda **http://localhost:3000** adresini aç. Durdurmak için terminalde `Ctrl + C`.

**Hata alırsan:**
- `MongoDB bağlantı hatası`: `.env` dosyasındaki bağlantı dizesi yanlış, şifre hatalı, Atlas'ta IP eklenmemiş ya da yerel MongoDB çalışmıyor olabilir.
- `npm` tanınmıyor: Node.js kurulumundan sonra terminali kapatıp yeniden aç.
- Port 3000 dolu: `.env` içine `PORT=3001` yaz.

---

## 2. Test etmek isteyenler için

### Otomatik test (MongoDB bağlantısını ve CRUD'u doğrular)

```
npm run test-crud
```

Bu komut ayrı bir test veritabanı (`siberguvenlik_test`) kullanır, ekle / oku / güncelle / sil işlemlerini gerçek MongoDB'de dener ve her kontrolün sonucunu `[GEÇTİ]` / `[KALDI]` olarak yazar. Test sonunda kendi verisini siler; asıl veritabanındaki kayıtlara dokunmaz. Bağlantı kurulamazsa nedenini yazar.

### Elle test listesi (tarayıcıda)

1. **Ekle:** "+ Yeni Olay" > tüm alanları doldur > Kaydet. Tabloda `OLY-0001` numarasıyla görünmeli.
2. İkinci bir olay ekle; numarası `OLY-0002` olmalı. Üstteki sayı kartları güncellenmeli.
3. **Görüntüle:** "Görüntüle" ile detay penceresi açılmalı.
4. **Güncelle:** "Düzenle" > durumu "Çözüldü" yap > Kaydet. Tablo ve kartlar değişmeli. Sayfayı yenileyince değişiklik kalmalı (veritabanına yazıldığının kanıtı).
5. **Sil:** "Sil" > onay penceresinde "Sil". Kayıt kaybolmalı, sayfa yenilenince geri gelmemeli.
6. **Doğrulama:** Başlığa sadece boşluk yazıp kaydetmeyi dene; hata mesajı çıkmalı.
7. **Filtre:** Risk / durum / tür listelerini ve arama kutusunu dene.

Bulduğun hataları (hangi adımda, ne gördüğün, varsa terminaldeki mesaj) yaz.

---

## 3. Test durumu (dürüst özet)

| Kontrol | Durum |
|---|---|
| Mongoose şeması (zorunlu alanlar, geçerli türler/riskler/durumlar) | Test edildi (şema doğrulaması, veritabanı olmadan) |
| API route'ları (ekle/listele/güncelle/sil, hata kodları) | Test edildi, **sahte (bellek içi) modelle** |
| Arayüz (ekle, düzenle, sil, filtre, arama, XSS denemesi) | Test edildi, gerçek tarayıcıda, **sahte modelle** |
| Gerçek MongoDB'ye bağlantı | **Henüz test edilmedi** |
| CRUD'un gerçek MongoDB'de çalışması | **Henüz test edilmedi** (`npm run test-crud` bunun için yazıldı) |
| Olay numarası sayacı (`Sayac` koleksiyonu) | **Henüz gerçek MongoDB'de test edilmedi** |

---

## 4. Özellikler

Her olay kaydında: olay numarası (otomatik: OLY-0001, OLY-0002 …), başlık, tür, risk seviyesi, etkilenen cihaz, açıklama, olay tarihi ve durum tutulur.

- **Olay türleri:** Yetkisiz erişim, Kimlik avı (Phishing), Zararlı yazılım, Şüpheli giriş denemesi, Veri ihlali, Diğer
- **Risk seviyeleri:** Düşük, Orta, Yüksek, Kritik
- **Durumlar:** Yeni, İnceleniyor, Çözüldü

| İşlem | Arayüz | API |
|---|---|---|
| CREATE (ekle) | "+ Yeni Olay" | `POST /api/olaylar` |
| READ (listele / görüntüle) | Tablo ve "Görüntüle" | `GET /api/olaylar`, `GET /api/olaylar/:id` |
| UPDATE (güncelle) | "Düzenle" | `PUT /api/olaylar/:id` |
| DELETE (sil) | "Sil" (onay penceresiyle) | `DELETE /api/olaylar/:id` |

Liste; arama (no, başlık, cihaz) ile risk, durum ve türe göre filtrelenebilir. Sunucu tarafı doğrulama: başlık, tür, risk, cihaz ve tarih zorunlu; tür, risk ve durum yalnızca tanımlı değerlerden biri olabilir; olay numarası sunucuda üretilir ve değiştirilemez. Hatalı istek `400`, olmayan kayıt `404` döner.

## 5. Proje yapısı

```
server.js            Express uygulaması ve MongoDB bağlantısı
models/Olay.js       Olay şeması (alanlar, enum'lar, doğrulama)
models/Sayac.js      Olay numarası için atomik sayaç
routes/olaylar.js    CRUD route'ları
public/              Arayüz (index.html, style.css, app.js)
test-crud.js         Gerçek MongoDB üzerinde CRUD testi (npm run test-crud)
.env.example         Örnek ayar dosyası (gerçek bilgi içermez)
```
