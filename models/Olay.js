const mongoose = require("mongoose");

const OLAY_TURLERI = [
  "Yetkisiz erişim",
  "Kimlik avı (Phishing)",
  "Zararlı yazılım",
  "Şüpheli giriş denemesi",
  "Veri ihlali",
  "Diğer",
];
const RISK_SEVIYELERI = ["Düşük", "Orta", "Yüksek", "Kritik"];
const DURUMLAR = ["Yeni", "İnceleniyor", "Çözüldü"];

const olaySchema = new mongoose.Schema(
  {
    // Otomatik üretilir (OLY-0001, OLY-0002 ...), güncellemede değişmez.
    olayNo: { type: String, unique: true, required: true },
    baslik: {
      type: String,
      required: [true, "Olay başlığı zorunludur"],
      trim: true,
      maxlength: [120, "Başlık en fazla 120 karakter olabilir"],
    },
    tur: {
      type: String,
      required: [true, "Olay türü zorunludur"],
      enum: { values: OLAY_TURLERI, message: "Geçersiz olay türü" },
    },
    risk: {
      type: String,
      required: [true, "Risk seviyesi zorunludur"],
      enum: { values: RISK_SEVIYELERI, message: "Geçersiz risk seviyesi" },
    },
    cihaz: { type: String, required: [true, "Etkilenen cihaz zorunludur"], trim: true },
    aciklama: { type: String, trim: true, default: "", maxlength: [2000, "Açıklama en fazla 2000 karakter olabilir"] },
    tarih: { type: Date, required: [true, "Olay tarihi zorunludur"], default: Date.now },
    durum: {
      type: String,
      enum: { values: DURUMLAR, message: "Geçersiz durum" },
      default: "Yeni",
    },
  },
  { timestamps: true }
);

const Olay = mongoose.model("Olay", olaySchema);
Olay.OLAY_TURLERI = OLAY_TURLERI;
Olay.RISK_SEVIYELERI = RISK_SEVIYELERI;
Olay.DURUMLAR = DURUMLAR;

module.exports = Olay;
