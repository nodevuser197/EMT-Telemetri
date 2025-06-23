/**
 * Logger Modülü
 * Detaylı loglama fonksiyonları sağlayan yardımcı modül
 */

const fs = require("fs");
const path = require("path");

class Logger {
  constructor(options = {}) {
    // Temel ayarlar
    this.logDir = options.logDir || path.join(__dirname, "logs");
    this.logFile = options.logFile || "app.log";
    this.logLevel = options.logLevel || "info";
    this.consoleOutput = options.consoleOutput !== false;
    this.fileOutput = options.fileOutput !== false;
    this.maxFileSize = options.maxFileSize || 5 * 1024 * 1024; // 5MB
    this.maxFiles = options.maxFiles || 5;
    this.colorize = options.colorize !== false;

    // Log seviyelerini tanımla
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      http: 3,
      verbose: 4,
      debug: 5,
      silly: 6,
    };

    // Log klasörünün var olduğundan emin ol
    this.ensureLogDirectory();

    // Renkler
    this.colors = {
      error: "\x1b[31m", // Kırmızı
      warn: "\x1b[33m", // Sarı
      info: "\x1b[36m", // Cyan
      http: "\x1b[35m", // Magenta
      verbose: "\x1b[32m", // Yeşil
      debug: "\x1b[31m", // Kırmızı (değiştirildi)
      silly: "\x1b[37m", // Beyaz
      reset: "\x1b[0m", // Reset
    };
  }

  // Log dizininin var olduğundan emin ol
  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  // Log dosyalarını kontrol et ve gerekirse rotasyon uygula
  checkLogFileRotation() {
    const logFilePath = path.join(this.logDir, this.logFile);

    if (fs.existsSync(logFilePath)) {
      const stats = fs.statSync(logFilePath);

      // Dosya boyutu max boyutu aştı mı?
      if (stats.size > this.maxFileSize) {
        this.rotateLogFiles();
      }
    }
  }

  // Log dosyalarını rotasyon uygula
  rotateLogFiles() {
    // Arşiv klasörünün var olduğundan emin ol
    const archiveDir = path.join(this.logDir, "archive");
    if (!fs.existsSync(archiveDir)) {
      fs.mkdirSync(archiveDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/:/g, "-");
    const logFilePath = path.join(this.logDir, this.logFile);
    const newLogFilePath = path.join(
      archiveDir,
      `${this.logFile}.${timestamp}`
    );

    // Mevcut log dosyasını arşive taşı
    try {
      // Mevcut dosya varsa arşive taşı
      if (fs.existsSync(logFilePath)) {
        fs.renameSync(logFilePath, newLogFilePath);
      }

      // Arşiv dosyalarını kontrol et ve fazlaysa en eskileri sil
      const archiveFiles = fs
        .readdirSync(archiveDir)
        .filter((file) => file.startsWith(this.logFile))
        .map((file) => path.join(archiveDir, file));

      // Dosyaları değiştirme tarihine göre sırala (eskiden yeniye)
      archiveFiles.sort((a, b) => {
        return fs.statSync(a).mtime.getTime() - fs.statSync(b).mtime.getTime();
      });

      // Maksimum dosya sayısının üstündekileri sil
      while (archiveFiles.length > this.maxFiles) {
        const fileToDelete = archiveFiles.shift();
        fs.unlinkSync(fileToDelete);
      }
    } catch (error) {
      console.error(`Log rotasyonu sırasında hata: ${error.message}`);
    }
  }

  // Log mesajı oluştur
  formatLogMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    let formattedMeta = "";

    // Meta verileri formatla
    if (Object.keys(meta).length > 0) {
      try {
        formattedMeta = JSON.stringify(meta);
      } catch (e) {
        formattedMeta = "[Meta Format Hatası]";
      }
    }

    // Log mesajını oluştur
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${
      formattedMeta ? " " + formattedMeta : ""
    }`;
  }

  // Dosyaya log yaz
  writeToFile(message) {
    if (!this.fileOutput) return;

    this.checkLogFileRotation();

    const logFilePath = path.join(this.logDir, this.logFile);

    try {
      fs.appendFileSync(logFilePath, message + "\n");
    } catch (error) {
      console.error(`Log dosyasına yazma hatası: ${error.message}`);
    }
  }

  // Konsola log yaz
  writeToConsole(level, message) {
    if (!this.consoleOutput) return;

    if (this.colorize) {
      console.log(`${this.colors[level]}${message}${this.colors.reset}`);
    } else {
      console.log(message);
    }
  }

  // Belirli seviyede log oluştur
  log(level, message, meta = {}) {
    // Eğer log seviyesi mevcut ayardan yüksekse işleme
    if (this.levels[level] > this.levels[this.logLevel]) {
      return;
    }

    const formattedMessage = this.formatLogMessage(level, message, meta);

    // Konsola yaz
    this.writeToConsole(level, formattedMessage);

    // Dosyaya yaz
    this.writeToFile(formattedMessage);
  }

  // Çeşitli log seviyeleri için metodlar
  error(message, meta = {}) {
    this.log("error", message, meta);
  }

  warn(message, meta = {}) {
    this.log("warn", message, meta);
  }

  info(message, meta = {}) {
    this.log("info", message, meta);
  }

  http(message, meta = {}) {
    this.log("http", message, meta);
  }

  verbose(message, meta = {}) {
    this.log("verbose", message, meta);
  }

  debug(message, meta = {}) {
    this.log("debug", message, meta);
  }

  silly(message, meta = {}) {
    this.log("silly", message, meta);
  }

  // Buffer veya binary veriyi HEX olarak döndür
  static bufferToHex(buffer) {
    if (Buffer.isBuffer(buffer)) {
      return buffer.toString("hex");
    } else if (typeof buffer === "string") {
      return Buffer.from(buffer).toString("hex");
    } else {
      try {
        return Buffer.from(String(buffer)).toString("hex");
      } catch (e) {
        return "[Hex dönüşüm hatası]";
      }
    }
  }
}

module.exports = Logger;
