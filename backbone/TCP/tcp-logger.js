/**
 * TCP Logger Modülü
 * TCP sunucusu için özelleştirilmiş loglama fonksiyonları
 */

const Logger = require("./logger");

class TCPLogger extends Logger {
  constructor(options = {}) {
    // Varsayılan TCP loglama ayarlarını belirle
    const tcpOptions = {
      logDir: options.logDir || "./logs",
      logFile: options.logFile || "tcp-server.log",
      logLevel: options.logLevel || "debug",
      ...options,
    };

    super(tcpOptions);

    this.info("TCP Logger başlatıldı");
  }

  // TCP bağlantısı başladığında
  connectionStarted(socket) {
    const clientIp = socket.remoteAddress;
    const clientPort = socket.remotePort;

    this.info(`Yeni bağlantı kabul edildi`, {
      clientIp,
      clientPort,
      localPort: socket.localPort,
      connectionId: `${clientIp}:${clientPort}`,
    });
  }

  // TCP bağlantısı kapandığında
  connectionClosed(socket, reason = "") {
    const clientIp = socket.remoteAddress;
    const clientPort = socket.remotePort;

    this.info(`Bağlantı kapatıldı`, {
      clientIp,
      clientPort,
      connectionId: `${clientIp}:${clientPort}`,
      reason,
    });
  }

  // TCP bağlantı hatası oluştuğunda
  connectionError(socket, error) {
    const clientIp = socket.remoteAddress;
    const clientPort = socket.remotePort;

    this.error(`Bağlantı hatası`, {
      clientIp,
      clientPort,
      connectionId: `${clientIp}:${clientPort}`,
      errorMessage: error.message,
      errorStack: error.stack,
    });
  }

  // Veri alındığında
  dataReceived(socket, data) {
    const clientIp = socket.remoteAddress;
    const clientPort = socket.remotePort;
    const dataSize = data.length;
    const hexData = Logger.bufferToHex(data);

    this.debug(`Veri alındı`, {
      clientIp,
      clientPort,
      connectionId: `${clientIp}:${clientPort}`,
      dataSize,
      hexData,
      dataPreview: this.getDataPreview(data),
    });
  }

  // Veri gönderildiğinde
  dataSent(socket, data) {
    const clientIp = socket.remoteAddress;
    const clientPort = socket.remotePort;
    const dataSize = data.length;
    const hexData = Logger.bufferToHex(data);

    this.debug(`Veri gönderildi`, {
      clientIp,
      clientPort,
      connectionId: `${clientIp}:${clientPort}`,
      dataSize,
      hexData,
      dataPreview: this.getDataPreview(data),
    });
  }

  // WebSocket'e iletilen veri
  dataForwardedToWebSocket(socket, parsedData) {
    const clientIp = socket.remoteAddress;
    const clientPort = socket.remotePort;

    this.info(`Veri WebSocket'e iletildi`, {
      clientIp,
      clientPort,
      connectionId: `${clientIp}:${clientPort}`,
      parsedData,
    });
  }

  // Veri işleme hatası
  dataParsingError(socket, data, error) {
    const clientIp = socket.remoteAddress;
    const clientPort = socket.remotePort;
    const hexData = Logger.bufferToHex(data);

    this.error(`Veri işleme hatası`, {
      clientIp,
      clientPort,
      connectionId: `${clientIp}:${clientPort}`,
      hexData,
      errorMessage: error.message,
      errorStack: error.stack,
    });
  }

  // WebSocket bağlantı durumu
  webSocketConnectionStatus(status, details = {}) {
    this.info(`WebSocket bağlantı durumu: ${status}`, details);
  }

  // Sunucu başlatıldığında
  serverStarted(port) {
    this.info(`TCP Sunucusu başlatıldı`, {
      port,
      timestamp: new Date().toISOString(),
    });
  }

  // Sunucu hatası
  serverError(error) {
    this.error(`TCP Sunucu hatası`, {
      errorMessage: error.message,
      errorStack: error.stack,
    });
  }

  // Sunucu kapandığında
  serverClosed() {
    this.info(`TCP Sunucusu kapatıldı`);
  }

  // İstatistik loglama
  logStats(stats) {
    this.info(`TCP Sunucu istatistikleri`, stats);
  }

  // Veri önizlemesi oluştur (binary veya uzun verileri okunaklı yap)
  getDataPreview(data, maxLength = 200) {
    try {
      // Buffer ise
      if (Buffer.isBuffer(data)) {
        // Önce text olarak görmeyi dene
        const textPreview = data.toString(
          "utf8",
          0,
          Math.min(data.length, maxLength)
        );

        // Okunaksız karakterleri hesapla
        const unreadableCount = textPreview
          .split("")
          .filter(
            (char) =>
              char.charCodeAt(0) < 32 &&
              char.charCodeAt(0) !== 10 &&
              char.charCodeAt(0) !== 13
          ).length;
        const readabilityRatio = unreadableCount / textPreview.length;

        // Okunaklılık oranı düşükse text olarak, değilse hex olarak göster
        if (readabilityRatio < 0.1) {
          return textPreview + (data.length > maxLength ? "..." : "");
        } else {
          return `[Binary data, first ${Math.min(
            maxLength / 2,
            data.length
          )} bytes]: ${data.toString(
            "hex",
            0,
            Math.min(data.length, maxLength / 2)
          )}${data.length > maxLength / 2 ? "..." : ""}`;
        }
      }
      // String ise
      else if (typeof data === "string") {
        return (
          data.substring(0, maxLength) + (data.length > maxLength ? "..." : "")
        );
      }
      // Object/JSON ise
      else if (typeof data === "object") {
        const json = JSON.stringify(data);
        return (
          json.substring(0, maxLength) + (json.length > maxLength ? "..." : "")
        );
      }
      // Diğer türler
      else {
        return (
          String(data).substring(0, maxLength) +
          (String(data).length > maxLength ? "..." : "")
        );
      }
    } catch (e) {
      return `[Preview Error: ${e.message}]`;
    }
  }
}

module.exports = TCPLogger;
