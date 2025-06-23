const net = require("net");
const WebSocket = require("ws");
const TCPLogger = require("./tcp-logger");
const path = require("path");
const UptimeTimestampManager = require("./uptime-timestamp-manager"); // Yeni timestamp manager

// Logger oluştur
const logger = new TCPLogger({
  logDir: path.join(__dirname, "logs"),
  logFile: "tcp-server.log",
  logLevel: "debug", // Detaylı log için debug seviyesi
  consoleOutput: true,
  fileOutput: true,
});

const PORT = 4000;
const INITIAL_CLIENT_TIMEOUT = 60000; // İlk bağlanan client için 60 saniye
const NORMAL_CLIENT_TIMEOUT = 60000; // İlk mesajdan sonra 60 saniye

// Mesaj aralığı istatistikleri
const MESSAGE_INTERVAL_STATS = {
  enabled: true,
  averageInterval: 0,
  minInterval: Infinity,
  maxInterval: 0,
  totalIntervals: 0,
  intervalSum: 0,
  lastIntervals: [], // Son 10 interval'ı tutar
  maxHistorySize: 10,
};

// WebSocket sunucusu bağlantısı
const wsServerAddress = "ws://localhost:3000";
let wsClient = null;
let reconnectTimeout = null;

// Aktif client bağlantıları ve son mesaj zamanları
const activeClients = new Map();
let lastGlobalMessageTime = Date.now(); // Son mesaj zamanı (global)

// İstatistikler
const stats = {
  totalConnections: 0,
  activeConnections: 0,
  messagesReceived: 0,
  messagesSent: 0,
  errors: 0,
  timeoutDisconnections: 0,
  initialTimeoutDisconnections: 0, // İlk timeout disconnection'ları
  normalTimeoutDisconnections: 0, // Normal timeout disconnection'ları
  atCommandsFiltered: 0,
  intervalTimeouts: 0, // Interval timeout'larından dolayı kesilen bağlantılar
  startTime: new Date(),
};

// AT komutlarını kontrol eden fonksiyon
function isATCommand(buffer) {
  // Buffer'ı string'e çevir
  const dataString = buffer.toString("ascii");

  // AT komutları genelde "AT" ile başlar
  if (dataString.startsWith("AT")) {
    return true;
  }

  // Bilinen AT komutlarını kontrol et
  const atCommands = [
    "AT+QISEND",
    "AT+QICLOSE",
    "AT+QIOPEN",
    "AT+CGDCONT",
    "AT+CGACT",
    "AT+CFUN",
    "AT+CSQ",
    "AT+CREG",
    "AT+CGATT",
  ];

  return atCommands.some((cmd) => dataString.includes(cmd));
}

// WebSocket client bağlantı fonksiyonu
function connectToWebSocket() {
  logger.info("WebSocket sunucusuna bağlanmaya çalışılıyor", {
    serverAddress: wsServerAddress,
  });

  wsClient = new WebSocket(wsServerAddress);

  wsClient.on("open", () => {
    logger.info("WebSocket sunucusuna bağlantı başarılı");
    logger.webSocketConnectionStatus("Connected", {
      serverAddress: wsServerAddress,
    });
  });

  wsClient.on("close", (code, reason) => {
    logger.warn("WebSocket sunucusu bağlantısı kesildi, yeniden bağlanılacak", {
      code,
      reason: reason || "Belirtilmemiş",
    });

    logger.webSocketConnectionStatus("Disconnected", {
      serverAddress: wsServerAddress,
      code,
      reason: reason || "Belirtilmemiş",
    });

    // Mevcut yeniden bağlanma zamanlayıcısını temizle
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
    }

    // 5 saniye sonra yeniden bağlan
    reconnectTimeout = setTimeout(() => {
      logger.info("WebSocket sunucusuna yeniden bağlanma girişimi");
      connectToWebSocket();
    }, 5000);
  });

  wsClient.on("error", (err) => {
    logger.error("WebSocket bağlantı hatası", {
      errorMessage: err.message,
      errorStack: err.stack,
    });

    logger.webSocketConnectionStatus("Error", {
      serverAddress: wsServerAddress,
      errorMessage: err.message,
    });

    stats.errors++;
  });

  // WebSocket mesajları
  wsClient.on("message", (data) => {
    logger.debug("WebSocket sunucusundan mesaj alındı", {
      data: logger.getDataPreview(data),
    });
  });
}

// WebSocket sunucusuna bağlan
connectToWebSocket();

// Gelen verileri parse etme fonksiyonu - Çoklu paket desteği
function parseExDataPack(buffer) {
  // Önce AT komutu mu kontrol et
  if (isATCommand(buffer)) {
    logger.warn("AT komutu tespit edildi, telemetri parse'ı atlanıyor", {
      bufferHex: buffer.toString("hex"),
      dataPreview: buffer.toString("ascii").substring(0, 20),
    });
    stats.atCommandsFiltered++;
    return null;
  }

  // Tek paket (10 byte)
  if (buffer.length === 10) {
    return parseSinglePacket(buffer);
  }

  // Çoklu paket - 0xFD separator ile ayrım
  if (buffer.length > 10) {
    logger.info("Çoklu paket tespit edildi", {
      bufferLength: buffer.length,
      bufferHex: buffer.toString("hex"),
    });

    // Buffer'ı 0xFD separator'üne göre split et
    const packets = [];
    const rawPackets = [];

    // 0xFD pozisyonlarını bul
    const separatorPositions = [];
    for (let i = 0; i < buffer.length; i++) {
      if (buffer[i] === 0xfd) {
        separatorPositions.push(i);
      }
    }

    logger.debug("0xFD separator pozisyonları:", separatorPositions);

    // Paketleri çıkar
    let startIndex = 0;

    // Her separator'a kadar olan veriyi paket olarak al
    for (const sepPos of separatorPositions) {
      const packetLength = sepPos - startIndex;

      if (packetLength === 10) {
        const packet = buffer.slice(startIndex, sepPos);
        rawPackets.push(packet);
        logger.debug(
          `Paket bulundu (${startIndex}-${sepPos}):`,
          packet.toString("hex")
        );
      } else {
        logger.warn(
          `Geçersiz paket boyutu: ${packetLength} byte (${startIndex}-${sepPos})`
        );
      }

      startIndex = sepPos + 1; // Separator'dan sonraki byte
    }

    // Son paket (separator olmadan biten)
    if (startIndex < buffer.length) {
      const remainingLength = buffer.length - startIndex;
      if (remainingLength === 10) {
        const packet = buffer.slice(startIndex);
        rawPackets.push(packet);
        logger.debug(
          `Son paket bulundu (${startIndex}-${buffer.length}):`,
          packet.toString("hex")
        );
      } else {
        logger.warn(`Son paket geçersiz boyut: ${remainingLength} byte`);
      }
    }

    logger.info(`${rawPackets.length} adet geçerli paket bulundu`);

    // Her paketi parse et
    rawPackets.forEach((packet, index) => {
      const parsed = parseSinglePacket(packet);
      if (parsed) {
        packets.push(parsed);
        logger.debug(`Paket ${index + 1} parse edildi:`, parsed);
      } else {
        logger.warn(`Paket ${index + 1} parse edilemedi`);
      }
    });

    return packets.length > 0 ? packets : null;
  }

  logger.error("Beklenmeyen buffer boyutu", {
    bufferLength: buffer.length,
    bufferHex: buffer.toString("hex"),
  });

  return null;
}
// Tek paketi parse eden fonksiyon
function parseSinglePacket(buffer) {
  if (buffer.length < 10) {
    logger.error("Eksik veri paketi alındı", {
      bufferLength: buffer.length,
      expectedLength: 10,
      bufferHex: buffer.toString("hex"),
    });
    return null;
  }

  try {
    // Debug için buffer içeriğini logla
    logger.debug("Buffer içeriği (hex):", buffer.toString("hex"));
    logger.debug("Buffer içeriği (decimal):", Array.from(buffer));

    // byte'ları çıkar - C struct packed olduğuna göre doğru yapı
    const dataPack = {
      speed: buffer[0], // uint8_t - 1 byte
      batteryVoltage: buffer[1], // uint8_t - 1 byte
      awaitkWh: buffer.readUInt16LE(2), // uint16_t - 2 byte Little Endian
      spentedkWh: buffer.readUInt16LE(4), // uint16_t - 2 byte Little Endian
      batteryTemperature: buffer[6], // uint8_t - 1 byte
      motorTemperature: buffer[7], // uint8_t - 1 byte
      bmsTemperature: buffer[8], // uint8_t - 1 byte
      segment: buffer[9], // uint8_t - 1 byte
    };

    // Veri değerlerinin mantıklı olup olmadığını kontrol et
    if (
      dataPack.speed > 15000 ||
      dataPack.batteryVoltage > 2000 ||
      dataPack.awaitkWh > 1000000 ||
      dataPack.spentedkWh > 1000000 ||
      dataPack.segment > 50
    ) {
      logger.warn("Telemetri verisi sınırların dışında, muhtemelen AT komutu", {
        parsedData: dataPack,
        bufferHex: buffer.toString("hex"),
        bufferAscii: buffer.toString("ascii"),
      });
      stats.atCommandsFiltered++;
      return null;
    }

    return dataPack;
  } catch (error) {
    logger.error("Veri paketi parse hatası", {
      errorMessage: error.message,
      bufferHex: buffer.toString("hex"),
    });
    return null;
  }
}

// Mesaj aralığını hesaplayan fonksiyon
function calculateMessageInterval(clientInfo) {
  const now = Date.now();

  if (
    clientInfo.lastMessageTime &&
    clientInfo.lastMessageTime !== clientInfo.connectTime
  ) {
    const interval = now - clientInfo.lastMessageTime;

    // Global istatistikleri güncelle
    if (MESSAGE_INTERVAL_STATS.enabled) {
      MESSAGE_INTERVAL_STATS.totalIntervals++;
      MESSAGE_INTERVAL_STATS.intervalSum += interval;
      MESSAGE_INTERVAL_STATS.averageInterval =
        MESSAGE_INTERVAL_STATS.intervalSum /
        MESSAGE_INTERVAL_STATS.totalIntervals;

      MESSAGE_INTERVAL_STATS.minInterval = Math.min(
        MESSAGE_INTERVAL_STATS.minInterval,
        interval
      );
      MESSAGE_INTERVAL_STATS.maxInterval = Math.max(
        MESSAGE_INTERVAL_STATS.maxInterval,
        interval
      );

      // Son interval'ları sakla
      MESSAGE_INTERVAL_STATS.lastIntervals.push(interval);
      if (
        MESSAGE_INTERVAL_STATS.lastIntervals.length >
        MESSAGE_INTERVAL_STATS.maxHistorySize
      ) {
        MESSAGE_INTERVAL_STATS.lastIntervals.shift();
      }
    }

    // Client-specific interval'ı güncelle
    if (!clientInfo.messageIntervals) {
      clientInfo.messageIntervals = [];
    }

    clientInfo.messageIntervals.push(interval);
    if (clientInfo.messageIntervals.length > 5) {
      // Son 5 interval'ı tut
      clientInfo.messageIntervals.shift();
    }

    // Client'in ortalama interval'ını hesapla
    clientInfo.averageInterval =
      clientInfo.messageIntervals.reduce((a, b) => a + b, 0) /
      clientInfo.messageIntervals.length;

    return interval;
  }

  return null;
}

// Dinamik timeout hesaplayan fonksiyon
function calculateDynamicTimeout(clientInfo) {
  if (!clientInfo.hasReceivedFirstMessage) {
    return INITIAL_CLIENT_TIMEOUT;
  }

  // Eğer yeterli veri varsa dinamik timeout hesapla
  if (
    clientInfo.averageInterval &&
    MESSAGE_INTERVAL_STATS.averageInterval > 0
  ) {
    // Ortalama interval'ın 3 katını timeout olarak kullan (minimum 7 saniye)
    const dynamicTimeout = Math.max(
      clientInfo.averageInterval * 3,
      NORMAL_CLIENT_TIMEOUT,
      MESSAGE_INTERVAL_STATS.averageInterval * 2.5
    );

    // Maksimum 30 saniye ile sınırla
    return Math.min(dynamicTimeout, 30000);
  }

  return NORMAL_CLIENT_TIMEOUT;
}
// Client timeout kontrolü yapan fonksiyon
function checkClientTimeouts() {
  const now = Date.now();
  const clientsToRemove = [];

  activeClients.forEach((clientInfo, socket) => {
    let timeoutLimit;
    let timeoutType;
    let timeSinceReference;

    if (!clientInfo.hasReceivedFirstMessage) {
      // İlk mesaj henüz gelmedi - bağlantı zamanından itibaren 10 saniye
      timeoutLimit = INITIAL_CLIENT_TIMEOUT;
      timeoutType = "initial";
      timeSinceReference = now - clientInfo.connectTime;
    } else {
      // İlk mesaj geldi - dinamik timeout hesapla
      timeoutLimit = calculateDynamicTimeout(clientInfo);
      timeoutType = clientInfo.averageInterval ? "dynamic" : "normal";
      timeSinceReference = now - clientInfo.lastMessageTime;
    }

    if (timeSinceReference > timeoutLimit) {
      logger.warn(
        `İstemci ${timeoutType} timeout süresi aşıldı, bağlantı kesiliyor`,
        {
          clientAddress: clientInfo.address,
          connectTime: new Date(clientInfo.connectTime).toISOString(),
          firstMessageTime: clientInfo.firstMessageTime
            ? new Date(clientInfo.firstMessageTime).toISOString()
            : "Henüz gelmedi",
          lastMessageTime: new Date(clientInfo.lastMessageTime).toISOString(),
          timeSinceReference: timeSinceReference + " ms",
          timeoutLimit: timeoutLimit + " ms",
          timeoutType: timeoutType,
          hasReceivedFirstMessage: clientInfo.hasReceivedFirstMessage,
          clientAverageInterval: clientInfo.averageInterval
            ? clientInfo.averageInterval + " ms"
            : "Hesaplanmadı",
          globalAverageInterval:
            MESSAGE_INTERVAL_STATS.averageInterval.toFixed(2) + " ms",
          lastIntervals: clientInfo.messageIntervals || [],
        }
      );

      // Socket'i kapat
      try {
        socket.destroy();
        stats.timeoutDisconnections++;

        // Timeout tipini istatistiklere ekle
        if (clientInfo.hasReceivedFirstMessage) {
          if (timeoutType === "dynamic") {
            stats.intervalTimeouts++;
          } else {
            stats.normalTimeoutDisconnections++;
          }
        } else {
          stats.initialTimeoutDisconnections++;
        }

        stats.activeConnections--;
      } catch (error) {
        logger.error("Socket kapatma hatası", {
          clientAddress: clientInfo.address,
          errorMessage: error.message,
        });
      }

      clientsToRemove.push(socket);
    }
  });

  // Map'ten kaldır
  clientsToRemove.forEach((socket) => {
    activeClients.delete(socket);
  });
}

// Her 2 saniyede bir timeout kontrolü yap
const timeoutCheckInterval = setInterval(checkClientTimeouts, 5000);
// Her 10 saniyede bir, 2 dakika boyunca hiç mesaj gelmezse uptime sıfırlama
const uptimeResetInterval = setInterval(() => {
  const now = Date.now();
  if (now - lastGlobalMessageTime > 40 * 1000) {
    // 2 dakika
    UptimeTimestampManager.reset();
    lastGlobalMessageTime = now; // Sıfırlama sonrası tekrar başlat
    logger.info("2 dakika boyunca mesaj alınmadı, uptime sıfırlandı.");
  }
}, 10000);

// Create a TCP server
const server = net.createServer((socket) => {
  const clientAddress = `${socket.remoteAddress}:${socket.remotePort}`;
  const currentTime = Date.now();

  // İstemci bilgilerini kaydet
  activeClients.set(socket, {
    address: clientAddress,
    lastMessageTime: currentTime,
    connectTime: currentTime,
    hasReceivedFirstMessage: false, // İlk mesaj henüz alınmadı
    firstMessageTime: null, // İlk mesaj zamanı
    messageIntervals: [], // Mesajlar arası süreler
    averageInterval: null, // Ortalama mesaj aralığı
  });

  // Bağlantı istatistiklerini güncelle
  stats.totalConnections++;
  stats.activeConnections++;
  UptimeTimestampManager.initSession(socket);
  logger.connectionStarted(socket);
  logger.info(`İstemci bağlandı: ${clientAddress}`);

  // Handle data from client
  socket.on("data", (data) => {
    lastGlobalMessageTime = Date.now(); // ← BU SATIRLARI EKLE İLK SATIRDA!

    // Son mesaj zamanını güncelle ve interval hesapla
    const clientInfo = activeClients.get(socket);
    if (clientInfo) {
      // Mesaj aralığını hesapla
      const messageInterval = calculateMessageInterval(clientInfo);

      // Son mesaj zamanını güncelle
      clientInfo.lastMessageTime = Date.now();

      // İlk mesaj mı kontrol et
      if (!clientInfo.hasReceivedFirstMessage) {
        clientInfo.hasReceivedFirstMessage = true;
        clientInfo.firstMessageTime = Date.now(); // İlk mesaj zamanını kaydet
        logger.info(
          "İstemciden ilk mesaj alındı, dinamik timeout sistemi başladı",
          {
            clientAddress,
            firstMessageTime: new Date(
              clientInfo.firstMessageTime
            ).toISOString(),
            initialTimeout: NORMAL_CLIENT_TIMEOUT + "ms",
          }
        );
      } else if (messageInterval) {
        // Dinamik timeout hesapla
        const dynamicTimeout = calculateDynamicTimeout(clientInfo);

        logger.debug("Mesaj aralığı hesaplandı", {
          clientAddress,
          messageInterval: messageInterval + "ms",
          clientAverageInterval: clientInfo.averageInterval.toFixed(2) + "ms",
          globalAverageInterval:
            MESSAGE_INTERVAL_STATS.averageInterval.toFixed(2) + "ms",
          currentTimeout: dynamicTimeout + "ms",
          lastIntervals: clientInfo.messageIntervals,
        });
      }
    }

    // İstatistikleri güncelle
    stats.messagesReceived++;

    logger.dataReceived(socket, data);
    logger.info(`${clientAddress} adresinden ${data.length} byte veri alındı`);

    // Önce AT komutu kontrolü yap
    if (isATCommand(data)) {
      logger.info("AT komutu tespit edildi, işlem atlanıyor", {
        clientAddress,
        command: data.toString("ascii").substring(0, 20),
      });

      // AT komutları için özel yanıt gönder
      socket.write("AT command received");
      logger.dataSent(socket, "AT command received");
      return; // Early return, telemetri parse'ına gitme
    }

    // Verileri parse et
    const parsedData = parseExDataPack(data);

    if (parsedData) {
      // Parse işlemi başarılı olduysa veri dönüşümlerini yap
      if (Array.isArray(parsedData)) {
        // Çoklu paket durumu - her paketi ayrı ayrı dönüştür
        parsedData.forEach((packet) => {
          packet.batteryVoltage = packet.spentedkWh / 100;
          const soc = packet.awaitkWh / 10;
          const maxCapacity = 117.6 * 11.2;
          packet.awaitkWh = ((soc * maxCapacity) / 100).toFixed(2);
          packet.spentedkWh = (maxCapacity - packet.awaitkWh).toFixed(2);
          const current =
            ((packet.motorTemperature << 8) | packet.bmsTemperature) / 10;
          packet.motorTemperature = current;
          packet.bmsTemperature = soc;
        });
      } else {
        // Tek paket durumu
        parsedData.batteryVoltage = parsedData.spentedkWh / 100; // Raw değer
        const soc = parsedData.awaitkWh / 10;
        const maxCapacity = 117.6 * 11.2;
        parsedData.awaitkWh = ((soc * maxCapacity) / 100).toFixed(2);
        parsedData.spentedkWh = (maxCapacity - parsedData.awaitkWh).toFixed(2);
        const current =
          ((parsedData.motorTemperature << 8) | parsedData.bmsTemperature) / 10;
        parsedData.motorTemperature = current;
        parsedData.bmsTemperature = soc;
      }

      // Tek paket mi çoklu paket mi kontrol et
      if (Array.isArray(parsedData)) {
        // Çoklu paket durumu
        const timestamps = UptimeTimestampManager.generateBulkTimestamps(
          socket,
          parsedData.length
        );

        logger.info("Çoklu paket verisi başarıyla parse edildi", {
          clientAddress,
          packetCount: parsedData.length,
        });

        // Her paketi WebSocket'e gönder
        parsedData.forEach((packet, index) => {
          if (wsClient && wsClient.readyState === WebSocket.OPEN) {
            const message = JSON.stringify({
              type: "telemetry",
              uptime: timestamps[index],
              value: packet,
              packetIndex: index,
              totalPackets: parsedData.length,
            });

            wsClient.send(message);
            stats.messagesSent++;

            logger.debug(
              `Paket ${index + 1}/${parsedData.length} WebSocket'e gönderildi`,
              {
                clientAddress,
                uptime: timestamps[index],
                packetData: packet,
              }
            );
          }
        });

        logger.info("Tüm paketler WebSocket sunucusuna iletildi", {
          clientAddress,
          packetCount: parsedData.length,
          uptimeRange: `${timestamps[0]}ms - ${
            timestamps[timestamps.length - 1]
          }ms`, // 🆕 uptime range ekle
        });
      } else {
        // Tek paket durumu
        const uptime = UptimeTimestampManager.generateSingleTimestamp(socket);
        logger.info("Veri başarıyla parse edildi", {
          clientAddress,
          parsedData,
          uptime,
        });

        if (wsClient && wsClient.readyState === WebSocket.OPEN) {
          const message = JSON.stringify({
            type: "telemetry",
            uptime: uptime,
            value: parsedData,
          });

          wsClient.send(message);
          stats.messagesSent++;

          logger.dataForwardedToWebSocket(socket, parsedData);
          logger.info("Veri WebSocket sunucusuna iletildi", {
            clientAddress,
            uptime,
          });
        }
      }

      if (!wsClient || wsClient.readyState !== WebSocket.OPEN) {
        logger.warn("WebSocket bağlantısı yok, veri iletilemedi", {
          clientAddress,
          wsStatus: wsClient ? wsClient.readyState : "No Connection",
        });
      }

      // Telemetri için onay mesajı gönder
      const responseMessage = Array.isArray(parsedData)
        ? `${parsedData.length} packets received and processed`
        : "Data received and processed";

      socket.write(responseMessage);
      logger.dataSent(socket, responseMessage);
    } else {
      logger.error("Veri parse edilemedi", {
        clientAddress,
        dataHex: data.toString("hex"),
        dataAscii: data.toString("ascii").substring(0, 50),
      });

      // Parse edilemeyen veriler için farklı yanıt
      socket.write("Data parse failed");
      logger.dataSent(socket, "Data parse failed");
    }
  });

  // Handle client disconnection
  socket.on("end", () => {
    // Map'ten kaldır
    activeClients.delete(socket);

    // İstatistikleri güncelle
    stats.activeConnections--;
    UptimeTimestampManager.clearSession(socket);
    logger.connectionClosed(socket, "Client disconnected");
    logger.info(`İstemci bağlantısı kesildi: ${clientAddress}`);
  });

  // Handle errors
  socket.on("error", (err) => {
    // Map'ten kaldır
    activeClients.delete(socket);

    // İstatistikleri güncelle
    stats.errors++;
    stats.activeConnections--;
    UptimeTimestampManager.clearSession(socket);

    logger.connectionError(socket, err);
    logger.error(`İstemci hatası (${clientAddress}): ${err.message}`);
  });

  // Socket kapatıldığında
  socket.on("close", () => {
    // Map'ten kaldır
    activeClients.delete(socket);

    // Eğer zaten düşürülmemişse istatistiği güncelle
    UptimeTimestampManager.clearSession(socket);
    if (stats.activeConnections > 0) {
      stats.activeConnections--;
    }
  });
});

// Periyodik olarak istatistikleri logla (her 5 dakikada bir)
const statsInterval = setInterval(() => {
  const now = new Date();
  const uptime = (now - stats.startTime) / 1000 / 60; // dakika cinsinden
  // const sessions = UptimeTimestampManager.getAllSessions();

  logger.logStats({
    uptime: uptime.toFixed(2) + " dakika",
    connections: {
      total: stats.totalConnections,
      active: stats.activeConnections,
      timeoutDisconnections: {
        total: stats.timeoutDisconnections,
        initial: stats.initialTimeoutDisconnections,
        normal: stats.normalTimeoutDisconnections,
        interval: stats.intervalTimeouts,
        // timestampSessions: sessions,
      },
    },
    messageIntervals: {
      enabled: MESSAGE_INTERVAL_STATS.enabled,
      globalAverage: MESSAGE_INTERVAL_STATS.averageInterval.toFixed(2) + " ms",
      minInterval:
        MESSAGE_INTERVAL_STATS.minInterval === Infinity
          ? "N/A"
          : MESSAGE_INTERVAL_STATS.minInterval + " ms",
      maxInterval: MESSAGE_INTERVAL_STATS.maxInterval + " ms",
      totalMeasured: MESSAGE_INTERVAL_STATS.totalIntervals,
      lastIntervals: MESSAGE_INTERVAL_STATS.lastIntervals.map((i) => i + "ms"),
    },
    messages: {
      received: stats.messagesReceived,
      sent: stats.messagesSent,
      averagePerMinute:
        uptime > 0
          ? ((stats.messagesReceived + stats.messagesSent) / uptime).toFixed(2)
          : 0,
    },
    filtering: {
      atCommandsFiltered: stats.atCommandsFiltered,
    },
    errors: stats.errors,
    wsStatus: wsClient ? wsClient.readyState : "No Connection",
    clientTimeoutSettings: {
      initialTimeout:
        INITIAL_CLIENT_TIMEOUT +
        " ms (bağlantı kurulduktan sonra ilk mesaj için)",
      normalTimeout:
        NORMAL_CLIENT_TIMEOUT + " ms (ilk mesajdan itibaren toplam süre)",
      checkInterval: "2000 ms",
    },
  });
}, 5 * 60 * 1000); // 5 dakika

// Start the server
server.listen(PORT, () => {
  logger.serverStarted(PORT);
  logger.info(`TCP Sunucusu ${PORT} portunda başlatıldı`);
  logger.info(
    `İstemci timeout süreleri: İlk mesaj ${INITIAL_CLIENT_TIMEOUT}ms, Sonraki mesajlar ${NORMAL_CLIENT_TIMEOUT}ms`
  );
  logger.info(`Uptime tabanlı timestamp sistemi aktif`);
});

// Handle server errors
server.on("error", (err) => {
  logger.serverError(err);
  logger.error(`Sunucu hatası: ${err.message}`);
});

// Güvenli kapatma işlemi
process.on("SIGINT", () => {
  logger.info("SIGINT sinyali alındı, sunucu kapatılıyor...");

  // Timeout kontrol zamanlayıcısını temizle
  clearInterval(timeoutCheckInterval);
  // Uptime reset zamanlayıcısını temizle
  clearInterval(uptimeResetInterval);

  // İstatistik zamanlayıcısını temizle
  clearInterval(statsInterval);

  // WebSocket yeniden bağlanma zamanlayıcısını temizle
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
  }

  // Tüm aktif client bağlantılarını kapat
  activeClients.forEach((clientInfo, socket) => {
    try {
      UptimeTimestampManager.clearSession(socket);
      socket.destroy();
    } catch (error) {
      logger.error("Client socket kapatma hatası", {
        clientAddress: clientInfo.address,
        errorMessage: error.message,
      });
    }
  });
  activeClients.clear();

  // WebSocket bağlantısını kapat
  if (wsClient) {
    wsClient.close();
  }

  // Sunucuyu kapat
  server.close(() => {
    logger.serverClosed();
    logger.info("TCP Sunucusu güvenli bir şekilde kapatıldı");
    process.exit(0);
  });

  // Eğer 5 saniye içinde kapanamazsa zorla kapat
  setTimeout(() => {
    logger.error("Sunucu zamanında kapatılamadı, zorla kapatılıyor");
    process.exit(1);
  }, 5000);
});
