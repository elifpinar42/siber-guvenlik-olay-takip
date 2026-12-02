require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const olayRoutes = require("./routes/olaylar");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/siberguvenlikdb";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/olaylar", olayRoutes);

// Bilinmeyen API yolları için JSON 404
app.use("/api", (req, res) => res.status(404).json({ hata: "Bulunamadı" }));

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log("MongoDB bağlantısı kuruldu");
    app.listen(PORT, () => console.log(`Sunucu: http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB bağlantı hatası:", err.message);
    process.exit(1);
  });
