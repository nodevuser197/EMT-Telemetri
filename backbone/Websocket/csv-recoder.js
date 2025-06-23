/**
 * CSV Recorder Modülü
 * Telemetri verilerini CSV dosyasına kaydetme fonksiyonları
 */

const fs = require("fs");
const path = require("path");

class CSVRecorder {
  constructor(options = {}) {
    // Kayıt dizini (varsayılan: 'recordings')
    this.recordingsDir =
      options.recordingsDir || path.join(__dirname, "recordings");

    // Kayıt durumu
    this.isRecording = false;
    this.currentStream = null;
    this.currentFilename = null;
    this.headers = [
      "zaman",
      "hız",
      "batarya_voltaj",
      "kalanWatt",
      "batarya_sicaklik",
      "soc", // Bu "akım" olacak
      "akım", // Bu "soc" olacak
    ];

    // Mesaj kuyruğu
    this.messageQueue = [];

    // CSV dosyasına yazma aralığı (ms) - daha hızlı güncellemeler için azaltıldı
    this.writeInterval = options.writeInterval || 300;
    this.intervalId = null;

    // Recordings dizini kontrolü
    this.ensureRecordingsDir();

    // Son kayıt zamanı izlemesi
    this.lastWriteTime = null;

    // Son yazma işlemi
    this.lastWritePromise = Promise.resolve();
  }

  // Kayıt dizininin var olduğundan emin ol
  ensureRecordingsDir() {
    if (!fs.existsSync(this.recordingsDir)) {
      fs.mkdirSync(this.recordingsDir, { recursive: true });
      console.log(`Recordings dizini oluşturuldu: ${this.recordingsDir}`);
    }
  }

  // Yeni bir kayıt başlat
  startRecording() {
    if (this.isRecording) {
      console.log("Kayıt zaten devam ediyor!");
      return false;
    }

    try {
      this.ensureRecordingsDir();

      // Dosya adı oluştur (tarih-zaman formatında)
      const now = new Date();
      const istanbulTime = new Date(
        now.toLocaleString("en-US", { timeZone: "Europe/Istanbul" })
      );
      const day = istanbulTime.getDate().toString().padStart(2, "0");
      const month = (istanbulTime.getMonth() + 1).toString().padStart(2, "0");
      const hour = istanbulTime.getHours().toString().padStart(2, "0");
      const minute = istanbulTime.getMinutes().toString().padStart(2, "0");

      this.currentFilename = `subu-tetra-emt-${day}_${month}-${hour}_${minute}.csv`;
      const filePath = path.join(this.recordingsDir, this.currentFilename);

      // CSV yazma stream'i oluştur
      this.currentStream = fs.createWriteStream(filePath, { flags: "w" });

      // CSV başlıklarını yaz
      this.currentStream.write(this.headers.join(",") + "\n");

      this.isRecording = true;

      // Belirli aralıklarla kayıt sırasını işle
      this.intervalId = setInterval(
        () => this.processQueue(),
        this.writeInterval
      );

      console.log(`Yeni kayıt başlatıldı: ${this.currentFilename}`);
      return true;
    } catch (error) {
      console.error("Kayıt başlatma hatası:", error);

      // Hata durumunda stream'i temizle
      if (this.currentStream) {
        this.currentStream.end();
        this.currentStream = null;
      }

      this.isRecording = false;
      this.currentFilename = null;
      return false;
    }
  }

  // Aktif kaydı durdur
  stopRecording() {
    if (!this.isRecording) {
      console.log("Aktif kayıt yok!");
      return false;
    }

    try {
      // Kalan tüm mesajları işle
      this.processQueue();

      // Interval'i temizle
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }

      // Stream'i kapat
      if (this.currentStream) {
        this.currentStream.end();
        this.currentStream = null;
      }

      console.log(`Kayıt durduruldu: ${this.currentFilename}`);

      // Kayıt durumunu güncelle
      const filename = this.currentFilename;
      this.isRecording = false;
      this.currentFilename = null;

      return true;
    } catch (error) {
      console.error("Kayıt durdurma hatası:", error);
      return false;
    }
  }

  // Kuyruğa mesaj ekle
  addToQueue(message) {
    if (!this.isRecording) return;

    // Sadece test ve telemetri tipindeki mesajları ekle
    if (message.type === "test" || message.type === "telemetry") {
      this.messageQueue.push(message);

      // Eğer kuyruk belirli bir boyuta ulaşırsa hemen işle
      if (this.messageQueue.length >= 5) {
        this.processQueue();
      }
    }
  }

  // Kuyruktaki mesajları işle ve CSV'ye yaz
  processQueue() {
    if (
      !this.isRecording ||
      !this.currentStream ||
      this.messageQueue.length === 0
    )
      return;

    // Son yazma işlemini bekle, ardından yeni yazma işlemini gerçekleştir
    this.lastWritePromise = this.lastWritePromise.then(() => {
      return new Promise((resolve) => {
        try {
          // Her bir mesajı CSV satırına dönüştür ve yaz
          this.messageQueue.forEach((message) => {
            try {
              // CSV satırını oluştur
              const csvLine = this.createCSVLine(message);
              if (csvLine) {
                this.currentStream.write(csvLine + "\n");
              }
            } catch (error) {
              console.error("CSV satırı yazma hatası:", error);
            }
          });

          // Yazma işleminden sonra buffer'ı hemen diske aktar
          this.currentStream.uncork();

          // Son yazma zamanını güncelle
          this.lastWriteTime = new Date();

          // Kuyruğu temizle
          this.messageQueue = [];
          resolve();
        } catch (error) {
          console.error("Kuyruk işleme hatası:", error);
          resolve();
        }
      });
    });
  }

  // Mesajı CSV satırına dönüştür
  createCSVLine(message) {
    try {
      const values = [];

      // Zaman (timestamp) - ms formatında
      values.push(message.timestamp || new Date().toISOString());

      // Diğer değerleri field mapping ile ekle
      if (message.value) {
        const fieldMapping = {
          hız: message.value.speed || "0",
          batarya_voltaj: message.value.batteryVoltage || "0",
          kalanWatt: message.value.awaitkWh || "0",
          batarya_sicaklik: message.value.batteryTemperature || "0",
          soc: message.value.bmsTemperature || "0", // tcpServer'da soc olarak dönüştürülüyor
          akım: message.value.motorTemperature || "0", // tcpServer'da akım olarak dönüştürülüyor
        };
        console.log("Field Mapping:", fieldMapping);
        console.log(message.value);

        // Her header için değeri ekle
        for (let i = 1; i < this.headers.length; i++) {
          const header = this.headers[i];
          values.push(this.escapeCSVValue(fieldMapping[header]));
        }
      } else {
        // value nesnesi yoksa boş değerler ekle
        for (let i = 1; i < this.headers.length; i++) {
          values.push("");
        }
      }

      return values.join(",");
    } catch (error) {
      console.error("CSV satırı oluşturma hatası:", error);
      return null;
    }
  }

  // CSV değerini escape et (virgül, çift tırnak vs. için)
  escapeCSVValue(value) {
    if (value === null || value === undefined) {
      return "";
    }

    const stringValue = String(value);

    // Virgül veya çift tırnak içeriyorsa, çift tırnak içine al
    if (stringValue.includes(",") || stringValue.includes('"')) {
      // Çift tırnakları çift tırnakla escape et
      return `"${stringValue.replace(/"/g, '""')}"`;
    }

    return stringValue;
  }

  // Kayıt durumunu al (UI'da göstermek için)
  getStatus() {
    return {
      isRecording: this.isRecording,
      filename: this.currentFilename,
      queueSize: this.messageQueue.length,
      lastWriteTime: this.lastWriteTime,
    };
  }

  // Son kayıt zamanını al
  getLastWriteTime() {
    return this.lastWriteTime;
  }
}

module.exports = CSVRecorder;
