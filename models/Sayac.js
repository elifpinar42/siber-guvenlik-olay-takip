const mongoose = require("mongoose");

// Olay numarası için atomik sayaç: iki istek aynı anda gelse bile aynı numara üretilmez.
const sayacSchema = new mongoose.Schema({
  _id: String,
  deger: { type: Number, default: 0 },
});

const Sayac = mongoose.model("Sayac", sayacSchema);

async function sonrakiOlayNo() {
  const s = await Sayac.findByIdAndUpdate(
    "olay",
    { $inc: { deger: 1 } },
    { new: true, upsert: true }
  );
  return "OLY-" + String(s.deger).padStart(4, "0");
}

module.exports = { Sayac, sonrakiOlayNo };
