/**
 * WebSocket Logger Modülü
 * WebSocket sunucusu için özelleştirilmiş loglama fonksiyonları
 */

const Logger = require("./logger");

class WSLogger extends Logger {
  constructor(options = {}) {
    // Varsayılan WebSocket loglama ayarlarını belirle
    const wsOptions = {
      logDir: options.logDir || "./logs",
      logFile: options.logFile || "websocket-server.log",
      logLevel: options.logLevel || "debug",
      ...options,
    };

    super(wsOptions);

    // Bağlantı istatistikleri
    this.stats = {
      totalConnections: 0,
      activeConnections: 0,
      messagesSent: 0,
      messagesReceived: 0,
      errors: 0,
      lastStatsUpdate: new Date(),
    };

    this.info("WebSocket Logger başlatıldı");

    // Periyodik istatistik loglama
    this.statsInterval = setInterval(() => {
      this.logStats();
    }, options.statsInterval || 5 * 60 * 1000); // Varsayılan: 5 dakika
  }

  // Temizlik işlemi
  close() {
    if (this.statsInterval) {
      clearInterval(this.statsInterval);
    }
  }

  // İstemci bağlantısı başladığında
  clientConnected(ws, req) {
    const ip = req.socket.remoteAddress;
    const port = req.socket.remotePort;
    const headers = req.headers;
    const url = req.url;

    this.stats.totalConnections++;
    this.stats.activeConnections++;

    this.info(`İstemci bağlandı`, {
      ip,
      port,
      connectionId: `${ip}:${port}`,
      url,
      userAgent: headers["user-agent"],
    });
  }

  // İstemci bağlantısı kapandığında
  clientDisconnected(ws, code, reason) {
    const clientInfo = this.getClientInfo(ws);
    this.stats.activeConnections = Math.max(
      0,
      this.stats.activeConnections - 1
    );

    this.info(`İstemci bağlantısı kesildi`, {
      ...clientInfo,
      code,
      reason: reason || "Belirtilmemiş",
    });
  }

  // İstemci bağlantı hatası oluştuğunda
  clientError(ws, error) {
    const clientInfo = this.getClientInfo(ws);
    this.stats.errors++;

    this.error(`İstemci bağlantı hatası`, {
      ...clientInfo,
      errorMessage: error.message,
      errorStack: error.stack,
    });
  }

  // İstemciden mesaj alındığında
  messageReceived(ws, message) {
    const clientInfo = this.getClientInfo(ws);
    this.stats.messagesReceived++;

    let parsedMessage = null;
    let messagePreview = "";

    try {
      // Mesajı JSON olarak parse etmeyi dene
      if (typeof message === "string") {
        parsedMessage = JSON.parse(message);
        messagePreview = this.truncateMessage(message);
      } else if (Buffer.isBuffer(message)) {
        messagePreview = `[Binary message, length: ${
          message.length
        }, hex: ${Logger.bufferToHex(message).substring(0, 100)}...]`;
      } else {
        messagePreview = `[Unknown message type: ${typeof message}]`;
      }
    } catch (e) {
      // JSON parse hatası, metin olarak değerlendir
      messagePreview = this.truncateMessage(message);
    }

    this.debug(`Mesaj alındı`, {
      ...clientInfo,
      messageType: typeof message,
      messageSize: message.length || 0,
      messagePreview,
      parsedMessage,
    });
  }

  // İstemciye mesaj gönderildiğinde
  messageSent(ws, message) {
    const clientInfo = this.getClientInfo(ws);
    this.stats.messagesSent++;

    let messagePreview = "";
    let parsedMessage = null;

    try {
      // Eğer string değilse JSON'a çevir
      if (typeof message !== "string") {
        message = JSON.stringify(message);
      }

      // Mesajı JSON olarak parse etmeyi dene
      parsedMessage = JSON.parse(message);
      messagePreview = this.truncateMessage(message);
    } catch (e) {
      // JSON parse hatası, metin olarak değerlendir
      messagePreview = this.truncateMessage(message);
    }

    this.debug(`Mesaj gönderildi`, {
      ...clientInfo,
      messageType: typeof message,
      messageSize: message.length || 0,
      messagePreview,
      parsedMessage,
    });
  }

  // TCP'den alınan veri
  tcpDataReceived(data) {
    try {
      let parsedData = null;
      let dataPreview = "";

      if (typeof data === "string") {
        parsedData = JSON.parse(data);
        dataPreview = this.truncateMessage(data);
      } else if (Buffer.isBuffer(data)) {
        dataPreview = `[Binary data, length: ${
          data.length
        }, hex: ${Logger.bufferToHex(data).substring(0, 100)}...]`;
      } else if (typeof data === "object") {
        parsedData = data;
        dataPreview = this.truncateMessage(JSON.stringify(data));
      } else {
        dataPreview = `[Unknown data type: ${typeof data}]`;
      }

      this.info(`TCP'den veri alındı`, {
        dataType: typeof data,
        dataPreview,
        parsedData,
      });
    } catch (e) {
      this.error(`TCP veri işleme hatası`, {
        error: e.message,
        stack: e.stack,
      });
    }
  }

  // TCP verisinin broadcast edilmesi
  dataBroadcast(data, recipientCount) {
    try {
      let dataPreview = "";
      let parsedData = null;

      if (typeof data === "string") {
        parsedData = JSON.parse(data);
        dataPreview = this.truncateMessage(data);
      } else if (typeof data === "object") {
        parsedData = data;
        dataPreview = this.truncateMessage(JSON.stringify(data));
      }

      this.info(`Veri yayınlandı (broadcast)`, {
        recipientCount,
        dataPreview,
        dataType: typeof data,
        parsedData,
      });
    } catch (e) {
      this.error(`Broadcast veri işleme hatası`, {
        error: e.message,
        stack: e.stack,
      });
    }
  }

  // Kayıt işlemleri durumu
  recordingStatus(status, filename) {
    this.info(`Kayıt durumu değişti`, {
      recording: status,
      filename: filename || "N/A",
    });
  }

  // HTTP sunucusu durumu
  httpServerStatus(status, port) {
    this.info(`HTTP Sunucu durumu: ${status}`, {
      port,
    });
  }

  // WebSocket sunucusu durumu
  wsServerStatus(status, details = {}) {
    this.info(`WebSocket Sunucu durumu: ${status}`, details);
  }

  // Sunucu hatası
  serverError(error) {
    this.stats.errors++;

    this.error(`Sunucu hatası`, {
      errorMessage: error.message,
      errorStack: error.stack,
    });
  }

  // Bağlantı zaman aşımı
  connectionTimeout(ws) {
    const clientInfo = this.getClientInfo(ws);

    this.warn(`Bağlantı zaman aşımı`, clientInfo);
  }

  // İstemci bilgisi al
  getClientInfo(ws) {
    try {
      const ip = ws._socket ? ws._socket.remoteAddress : "unknown";
      const port = ws._socket ? ws._socket.remotePort : 0;

      return {
        ip,
        port,
        connectionId: `${ip}:${port}`,
        readyState: this.getReadyStateText(ws.readyState),
      };
    } catch (e) {
      return {
        error: `Client info cannot be determined: ${e.message}`,
      };
    }
  }

  // WebSocket ReadyState metin karşılığını al
  getReadyStateText(readyState) {
    switch (readyState) {
      case 0:
        return "CONNECTING";
      case 1:
        return "OPEN";
      case 2:
        return "CLOSING";
      case 3:
        return "CLOSED";
      default:
        return `UNKNOWN (${readyState})`;
    }
  }

  // Mesajı kısalt (uzun mesajlar için)
  truncateMessage(message, maxLength = 500) {
    if (!message) return "";

    const strMessage = String(message);
    if (strMessage.length <= maxLength) {
      return strMessage;
    }

    return (
      strMessage.substring(0, maxLength) +
      `... [${strMessage.length - maxLength} more characters]`
    );
  }

  // İstatistikleri logla
  logStats() {
    const now = new Date();
    const uptimeMinutes = Math.round(
      (now - this.stats.lastStatsUpdate) / 1000 / 60
    );

    const stats = {
      timestamp: now.toISOString(),
      uptimeMinutes,
      connections: {
        total: this.stats.totalConnections,
        active: this.stats.activeConnections,
      },
      messages: {
        sent: this.stats.messagesSent,
        received: this.stats.messagesReceived,
      },
      errors: this.stats.errors,
      averages: {
        messagesPerMinute:
          uptimeMinutes > 0
            ? Math.round(
                (this.stats.messagesSent + this.stats.messagesReceived) /
                  uptimeMinutes
              )
            : 0,
      },
    };

    this.info(`WebSocket İstatistikleri`, stats);

    // Periyodik istatistikleri sıfırla
    this.stats.messagesSent = 0;
    this.stats.messagesReceived = 0;
    this.stats.errors = 0;
    this.stats.lastStatsUpdate = now;
  }
}

module.exports = WSLogger;
