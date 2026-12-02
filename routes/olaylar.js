const express = require("express");
const mongoose = require("mongoose");
const Olay = require("../models/Olay");
const { sonrakiOlayNo } = require("../models/Sayac");

const router = express.Router();

// İstemciden yalnızca bu alanlar kabul edilir (olayNo ve _id dışarıdan değiştirilemez).
const IZINLI_ALANLAR = ["baslik", "tur", "risk", "cihaz", "aciklama", "tarih", "durum"];

function govdeAlanlari(body) {
  const sonuc = {};
  for (const alan of IZINLI_ALANLAR) {
    if (body[alan] !== undefined) sonuc[alan] = body[alan];
  }
  return sonuc;
}

function idKontrol(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ hata: "Geçersiz id" });
  }
  next();
}

function hataYanit(res, err) {
  if (err.name === "ValidationError") {
    return res.status(400).json({ hata: Object.values(err.errors).map((e) => e.message).join(", ") });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ hata: `Geçersiz değer: ${err.path}` });
  }
  console.error(err);
  res.status(500).json({ hata: "Sunucu hatası" });
}

// Yardımcı: seçenek listeleri (arayüzdeki açılır listeler bunu kullanır)
router.get("/secenekler", (req, res) => {
  res.json({ turler: Olay.OLAY_TURLERI, riskler: Olay.RISK_SEVIYELERI, durumlar: Olay.DURUMLAR });
});

// READ: listele (isteğe bağlı filtre: ?durum=&risk=&tur=&q=)
router.get("/", async (req, res) => {
  try {
    const filtre = {};
    if (Olay.DURUMLAR.includes(req.query.durum)) filtre.durum = req.query.durum;
    if (Olay.RISK_SEVIYELERI.includes(req.query.risk)) filtre.risk = req.query.risk;
    if (Olay.OLAY_TURLERI.includes(req.query.tur)) filtre.tur = req.query.tur;
    if (typeof req.query.q === "string" && req.query.q.trim()) {
      // Kullanıcı girdisi regex'e çevrilmeden önce kaçırılır
      const q = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filtre.$or = [{ baslik: new RegExp(q, "i") }, { cihaz: new RegExp(q, "i") }, { olayNo: new RegExp(q, "i") }];
    }
    res.json(await Olay.find(filtre).sort({ tarih: -1, createdAt: -1 }));
  } catch (err) {
    hataYanit(res, err);
  }
});

// READ: tek kayıt
router.get("/:id", idKontrol, async (req, res) => {
  try {
    const olay = await Olay.findById(req.params.id);
    if (!olay) return res.status(404).json({ hata: "Olay bulunamadı" });
    res.json(olay);
  } catch (err) {
    hataYanit(res, err);
  }
});

// CREATE
router.post("/", async (req, res) => {
  try {
    const olayNo = await sonrakiOlayNo();
    const olay = await Olay.create({ ...govdeAlanlari(req.body), olayNo });
    res.status(201).json(olay);
  } catch (err) {
    hataYanit(res, err);
  }
});

// UPDATE
router.put("/:id", idKontrol, async (req, res) => {
  try {
    const olay = await Olay.findByIdAndUpdate(req.params.id, govdeAlanlari(req.body), {
      new: true,
      runValidators: true,
    });
    if (!olay) return res.status(404).json({ hata: "Olay bulunamadı" });
    res.json(olay);
  } catch (err) {
    hataYanit(res, err);
  }
});

// DELETE
router.delete("/:id", idKontrol, async (req, res) => {
  try {
    const olay = await Olay.findByIdAndDelete(req.params.id);
    if (!olay) return res.status(404).json({ hata: "Olay bulunamadı" });
    res.json({ mesaj: "Olay kaydı silindi" });
  } catch (err) {
    hataYanit(res, err);
  }
});

module.exports = router;
