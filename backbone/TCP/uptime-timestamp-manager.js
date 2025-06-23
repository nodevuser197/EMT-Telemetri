// Global Uptime Timestamp Sistemi
// Tek cihaz için basit global uptime counter

// Global değişkenler
let LAST_UPTIME = 0; // Son kaydedilen uptime (ms)
let LAST_DATA_TIME = null; // Son veri zamanı

class UptimeTimestampManager {
  constructor() {
    this.NORMAL_INTERVAL_MS = 1000; // Normal veri aralığı (1 saniye)
  }

  // Session başlatma (artık sadece log için)
  initSession(socket) {
    const clientAddress = `${socket.remoteAddress}:${socket.remotePort}`;
    console.log(`📍 Client bağlandı: ${clientAddress}`);
    return { clientAddress };
  }

  // Session temizleme (artık sadece log için)
  clearSession(socket) {
    const clientAddress = `${socket.remoteAddress}:${socket.remotePort}`;
    console.log(`🧹 Client bağlantısı kesildi: ${clientAddress}`);
  }

  // Tek veri için timestamp üret
  generateSingleTimestamp(socket) {
    const clientAddress = `${socket.remoteAddress}:${socket.remotePort}`;

    if (LAST_DATA_TIME === null) {
      // İlk veri
      LAST_UPTIME = 0;
      LAST_DATA_TIME = Date.now();
      console.log(
        `⏱️  İlk veri timestamp: ${LAST_UPTIME}ms (${clientAddress})`
      );
    } else {
      // Normal artış
      LAST_UPTIME += this.NORMAL_INTERVAL_MS;
      LAST_DATA_TIME = Date.now();
      console.log(
        `⏱️  Tek veri timestamp: ${LAST_UPTIME}ms (${clientAddress})`
      );
    }

    return LAST_UPTIME;
  }

  // Toplu veriler için timestamp dağıt
  generateBulkTimestamps(socket, dataCount) {
    const clientAddress = `${socket.remoteAddress}:${socket.remotePort}`;
    const now = Date.now();

    if (LAST_DATA_TIME === null) {
      // İlk toplu veri - 0'dan başla
      const timestamps = [];
      for (let i = 0; i < dataCount; i++) {
        timestamps.push(i * this.NORMAL_INTERVAL_MS);
      }

      LAST_UPTIME = (dataCount - 1) * this.NORMAL_INTERVAL_MS;
      LAST_DATA_TIME = now;

      console.log(
        `📦 İlk toplu veri (${dataCount} adet): 0ms - ${LAST_UPTIME}ms`
      );
      console.log(
        `📊 Toplu timestamp dağıtımı: ${timestamps.slice(0, 3).join(", ")}${
          dataCount > 3 ? "..." : ""
        }`
      );

      return timestamps;
    } else {
      // Yeniden bağlantı - kopma süresini hesapla ve dağıt
      const disconnectedDuration = now - LAST_DATA_TIME;
      const intervalPerPacket = disconnectedDuration / dataCount;

      console.log(`🔌 Yeniden bağlantı tespit edildi:`);
      console.log(`   - Son uptime: ${LAST_UPTIME}ms`);
      console.log(`   - Kopukta kaldığı süre: ${disconnectedDuration}ms`);
      console.log(`   - Veri sayısı: ${dataCount}`);
      console.log(
        `   - Paket başına aralık: ${intervalPerPacket.toFixed(1)}ms`
      );

      const timestamps = [];
      for (let i = 0; i < dataCount; i++) {
        const newUptime = LAST_UPTIME + (i + 1) * intervalPerPacket;
        timestamps.push(Math.round(newUptime));
      }

      LAST_UPTIME = timestamps[timestamps.length - 1];
      LAST_DATA_TIME = now;

      console.log(`🔄 Devam: ${timestamps[0]}ms - ${LAST_UPTIME}ms`);
      console.log(
        `📊 Toplu timestamp dağıtımı: ${timestamps.slice(0, 3).join(", ")}${
          dataCount > 3 ? "..." : ""
        }`
      );

      return timestamps;
    }
  }

  // Durum bilgisi (debug için)
  getGlobalStatus() {
    return {
      lastUptime: LAST_UPTIME,
      lastDataTime: LAST_DATA_TIME,
      lastDataAge: LAST_DATA_TIME ? Date.now() - LAST_DATA_TIME : null,
      isFirstData: LAST_DATA_TIME === null,
    };
  }

  // Sistem sıfırlama (gerekirse)
  reset() {
    LAST_UPTIME = 0;
    LAST_DATA_TIME = null;
    console.log(`🔄 Global uptime counter sıfırlandı`);
  }
}

// Tek instance export et
module.exports = new UptimeTimestampManager();
