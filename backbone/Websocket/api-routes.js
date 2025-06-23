/**
 * API Route İşleyicileri
 * HTTP API endpoint'lerini yöneten modül
 */

const fs = require("fs");
const path = require("path");
const url = require("url");

// Kayıtların bulunduğu dizini belirt
const recordingsDir = path.join(__dirname, "recordings");

// API isteklerini işleyen ana fonksiyon
function handleApiRequest(req, res) {
  // CORS başlıkları ekle
  setCorsHeaders(res);

  // OPTIONS isteği için hızlı dönüş (CORS preflight)
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // URL'yi parse et
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // API endpoint'lerini yönlendir
  if (pathname === "/api/recordings") {
    // Kayıtları listele
    handleListRecordings(res);
  } else if (pathname.startsWith("/api/recording/")) {
    // Belirli bir kaydı getir
    const filename = pathname.split("/api/recording/")[1];
    handleGetRecording(res, filename);
  } else {
    // 404 - Bulunamadı
    send404(res);
  }
}

// CORS başlıklarını ayarla
function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

// 404 Bulunamadı yanıtı
function send404(res) {
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
}

// API - Kayıtları listele
function handleListRecordings(res) {
  // recordings dizininin var olduğundan emin ol
  if (!fs.existsSync(recordingsDir)) {
    fs.mkdirSync(recordingsDir, { recursive: true });
  }

  fs.readdir(recordingsDir, (err, files) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Server error", details: err.message }));
      return;
    }

    // Sadece .csv dosyalarını filtrele
    const csvFiles = files.filter((file) => file.endsWith(".csv"));

    // Dosya bilgilerini al
    const recordings = csvFiles.map((file) => {
      const filePath = path.join(recordingsDir, file);
      const stats = fs.statSync(filePath);

      return {
        filename: file,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
      };
    });

    // Sonuçları yeni tarihten eskiye doğru sırala
    recordings.sort((a, b) => new Date(b.created) - new Date(a.created));

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        recordings,
        total: recordings.length,
      })
    );
  });
}

// API - Belirli bir kaydı getir
function handleGetRecording(res, filename) {
  // Güvenlik kontrolü - dosya adında path karakterleri olmamalı
  if (
    !filename ||
    filename.includes("/") ||
    filename.includes("\\") ||
    filename.includes("..")
  ) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Invalid filename" }));
    return;
  }

  const filePath = path.join(recordingsDir, filename);

  // Dosyanın var olup olmadığını kontrol et
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "File not found" }));
    return;
  }

  // Dosya boyutunu ve son değiştirilme zamanını al
  const stats = fs.statSync(filePath);

  // CSV dosyasını oku
  fs.readFile(filePath, "utf8", (err, data) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Server error", details: err.message }));
      return;
    }

    // CSV verisini JSON'a dönüştür
    try {
      const rows = data.trim().split("\n");
      const headers = rows[0].split(",");

      const records = [];
      for (let i = 1; i < rows.length; i++) {
        // Boş satırları atla
        if (!rows[i].trim()) continue;

        const row = rows[i].split(",");
        const record = {};

        for (let j = 0; j < headers.length; j++) {
          let value = j < row.length ? row[j] : "";

          // Sayısal değerleri dönüştür
          if (!isNaN(value) && value !== "") {
            value = Number(value);
          }

          record[headers[j]] = value;
        }

        records.push(record);
      }

      // Dosya meta bilgilerini ekle
      const fileInfo = {
        size: stats.size,
        lastModified: stats.mtime,
        created: stats.birthtime,
      };

      res.writeHead(200, {
        "Content-Type": "application/json",
        // Önbelleğe almayı engellemek için
        "Cache-Control":
          "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      });

      res.end(
        JSON.stringify({
          filename,
          headers,
          records,
          totalRecords: records.length,
          fileInfo: fileInfo,
        })
      );
    } catch (error) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: "Failed to parse CSV file",
          details: error.message,
        })
      );
    }
  });
}

module.exports = {
  handleApiRequest,
};
