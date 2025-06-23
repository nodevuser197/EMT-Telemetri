const WebSocket = require("ws");
const http = require("http");
const fs = require("fs");
const path = require("path");
const CSVRecorder = require("./csv-recoder"); // CSV Kaydedici modülünü import et
const apiRoutes = require("./api-routes"); // API route işleyicilerini import et
const WSLogger = require("./ws-logger"); // WebSocket Logger modülünü import et

// Logger oluştur
const logger = new WSLogger({
  logDir: path.join(__dirname, "logs"),
  logFile: "websocket-server.log",
  logLevel: "debug", // Detaylı log için debug seviyesi
  statsInterval: 5 * 60 * 1000, // İstatistikleri 5 dakikada bir logla
});

// Kayıtların saklanacağı dizin
const recordingsDir = path.join(__dirname, "recordings");

// Klasörün var olduğundan emin ol
if (!fs.existsSync(recordingsDir)) {
  fs.mkdirSync(recordingsDir, { recursive: true });
  logger.info("Recordings dizini oluşturuldu", { path: recordingsDir });
}

// HTTP sunucusu oluştur
const server = http.createServer((req, res) => {
  // HTTP isteğini logla
  logger.http(`HTTP isteği alındı: ${req.method} ${req.url}`, {
    method: req.method,
    url: req.url,
    headers: req.headers,
    remoteAddress: req.socket.remoteAddress,
  });

  // API isteklerini api-routes modülüne yönlendir
  apiRoutes.handleApiRequest(req, res);
});

// WebSocket sunucusunu HTTP sunucusu üzerinde başlat
const wss = new WebSocket.Server({ server });

// Bağlı istemcileri sakla
const clients = new Set();

// Test mesajı göndermek için bayrak
let sendingTestMessages = false;

// CSV Kaydedici örneği oluştur
const csvRecorder = new CSVRecorder({
  recordingsDir: recordingsDir,
});

// İstemci bağlantılarını yönet
wss.on("connection", (ws, req) => {
  // Yeni istemciyi kümeye ekle
  clients.add(ws);

  // Bağlantıyı logla
  logger.clientConnected(ws, req);

  // Ping/Pong ile bağlantı sağlamlığını kontrol et
  ws.isAlive = true;
  ws.on("pong", () => {
    ws.isAlive = true;
    logger.debug("Pong yanıtı alındı", logger.getClientInfo(ws));
  });

  // Bağlantı kurulduğunda mevcut kayıt durumunu gönder
  sendRecordingStatus(ws);

  // Gelen mesajları işle
  ws.on("message", (message) => {
    logger.messageReceived(ws, message);

    try {
      const parsedMessage = JSON.parse(message.toString());

      // Telemetri mesajı mı kontrol et
      if (parsedMessage.type === "telemetry") {
        // Uptime varsa bunu timestamp field'ına koy
        if (parsedMessage.uptime !== undefined) {
          parsedMessage.timestamp = `${parsedMessage.uptime}ms`; // Direkt uptime'ı kullan
        }

        // Telemetri verilerini tüm istemcilere ilet
        const filteredMessage = {
          type: parsedMessage.type,
          timestamp: parsedMessage.timestamp,
          value: {
            speed: parsedMessage.value?.speed,
            batteryVoltage: parsedMessage.value?.batteryVoltage,
            awaitkWh: parsedMessage.value?.awaitkWh,
            batteryTemperature: parsedMessage.value?.batteryTemperature,
            bmsTemperature: parsedMessage.value?.bmsTemperature, // soc
            motorTemperature: parsedMessage.value?.motorTemperature, // akım
          },
        };
        forwardTelemetryData(parsedMessage);

        // Kayıt aktifse veriyi CSV kaydediciye ekle
        csvRecorder.addToQueue(filteredMessage);
        return;
      }
      // Test mesajı mı kontrol et
      if (
        parsedMessage.type === "test" &&
        parsedMessage.message === "Bu bir test mesajıdır"
      ) {
        // Test mesajı gönderme durumunu değiştir
        sendingTestMessages = !sendingTestMessages;
        logger.info(
          `Test mesajı gönderimi ${
            sendingTestMessages ? "başlatıldı" : "durduruldu"
          }`
        );
      }

      // Kayıt komutlarını işle
      if (parsedMessage.type === "recording") {
        handleRecordingCommand(parsedMessage);
      }

      // Kayıt durumu sorgulama
      if (
        parsedMessage.type === "recordingStatus" &&
        parsedMessage.action === "check"
      ) {
        sendRecordingStatus(ws);
      }
    } catch (error) {
      logger.error("Mesaj işleme hatası", {
        errorMessage: error.message,
        errorStack: error.stack,
        rawMessage: message.toString(),
      });
    }
  });

  // İstemci bağlantı kesme işlemi
  ws.on("close", (code, reason) => {
    clients.delete(ws);
    logger.clientDisconnected(ws, code, reason);
  });

  // Bağlantı hataları
  ws.on("error", (error) => {
    logger.clientError(ws, error);
    clients.delete(ws);
  });
});

// Telemetri verilerini tüm istemcilere ilet
function forwardTelemetryData(telemetryData) {
  const telemetryMessage = JSON.stringify(telemetryData);

  let sentCount = 0;
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(telemetryMessage);
      sentCount++;
    }
  });

  logger.dataBroadcast(telemetryData, sentCount);
}

// Test mesajı gönder
function sendTestMessage() {
  // Sadece bayrak true ise gönder
  if (!sendingTestMessages) return;

  const testMessage = {
    type: "test",
    timestamp: new Date().toISOString(),
    value: {
      speed: parseFloat((Math.random() * 100).toFixed(2)),
      batteryVoltage: Math.floor(Math.random() * 6) + 70,
      awaitkWh: Math.floor(Math.random() * 51) + 450,
      spentedkWh: Math.floor(Math.random() * 100) + 1,
      batteryTemperature: Math.floor(Math.random() * 40) + 1,
      motorTemperature: Math.floor(Math.random() * 40) + 1,
      bmsTemperature: Math.floor(Math.random() * 40) + 1,
      segment: Math.floor(Math.random() * 28),
    },
  };

  const testMessageStr = JSON.stringify(testMessage);

  // Test mesajı oluşturulduğunu logla
  logger.info("Test mesajı oluşturuldu", { testMessage });

  let sentCount = 0;
  // Tüm istemcilere gönder
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(testMessageStr);
      logger.messageSent(client, testMessageStr);
      sentCount++;
    }
  });

  logger.info(`Test mesajı ${sentCount} istemciye gönderildi`);

  // Kayıt aktifse test mesajını da CSV kaydediciye ekle
  csvRecorder.addToQueue(testMessage);
}

// Kayıt durumunu cliente gönder
function sendRecordingStatus(client) {
  const status = csvRecorder.getStatus();

  const statusMessage = JSON.stringify({
    type: "recordStatus",
    recording: status.isRecording,
    timestamp: new Date().toISOString(),
    filename: status.filename,
  });

  if (client.readyState === WebSocket.OPEN) {
    client.send(statusMessage);
    logger.messageSent(client, statusMessage);
  }
}

// Kayıt durumunu tüm clientlere gönder
function broadcastRecordingStatus() {
  const status = csvRecorder.getStatus();

  const statusMessage = JSON.stringify({
    type: "recordStatus",
    recording: status.isRecording,
    timestamp: new Date().toISOString(),
    filename: status.filename,
  });

  let sentCount = 0;
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(statusMessage);
      logger.messageSent(client, statusMessage);
      sentCount++;
    }
  });

  logger.info(`Kayıt durumu ${sentCount} istemciye gönderildi`, {
    recording: status.isRecording,
    filename: status.filename,
  });
}

// Kayıt komutlarını işle
function handleRecordingCommand(message) {
  if (message.action === "start") {
    const success = csvRecorder.startRecording();
    logger.info(`Kayıt başlatma ${success ? "başarılı" : "başarısız"}`, {
      action: "start",
      success,
      newFilename: csvRecorder.getStatus().filename,
    });

    // Kayıt durumunu logla
    logger.recordingStatus(true, csvRecorder.getStatus().filename);
  } else if (message.action === "stop") {
    const filename = csvRecorder.getStatus().filename;
    const success = csvRecorder.stopRecording();
    logger.info(`Kayıt durdurma ${success ? "başarılı" : "başarısız"}`, {
      action: "stop",
      success,
      filename,
    });

    // Kayıt durumunu logla
    logger.recordingStatus(false, null);
  }

  // Güncel kayıt durumunu tüm clientlere bildir
  broadcastRecordingStatus();
}

// Bağlantı sağlamlığını kontrol etmek için interval
const intervalPing = setInterval(() => {
  let aliveCount = 0;
  let closedCount = 0;

  clients.forEach((ws) => {
    if (ws.isAlive === false) {
      logger.connectionTimeout(ws);
      ws.terminate();
      clients.delete(ws);
      closedCount++;
      return;
    }

    ws.isAlive = false;
    ws.ping();
    aliveCount++;
  });

  logger.verbose(
    `Bağlantı sağlamlığı kontrolü: ${aliveCount} aktif, ${closedCount} sonlandırıldı`
  );
}, 30000); // 30 saniyede bir

// 3 saniyede bir test mesajı gönder
const testMessageInterval = setInterval(sendTestMessage, 100);

// Sunucuyu 3000 portunda başlat
server.listen(3000, "0.0.0.0", () => {
  logger.httpServerStatus("Started", 3000);
  logger.wsServerStatus("Started", {
    port: 3000,
    host: "0.0.0.0",
    mode: "All Interfaces",
  });
  logger.info(
    "HTTP ve WebSocket sunucusu 0.0.0.0:3000 adresinde başlatıldı (tüm arayüzler)"
  );
});

// Güvenli kapatma işlemi
process.on("SIGINT", () => {
  logger.info("SIGINT sinyali alındı, sunucu kapatılıyor...");

  // Interval'leri temizle
  clearInterval(intervalPing);
  clearInterval(testMessageInterval);

  // Aktif kaydı durdur
  if (csvRecorder.isRecording) {
    csvRecorder.stopRecording();
    logger.info("Aktif kayıt durduruldu", {
      filename: csvRecorder.currentFilename,
    });
  }

  // Tüm istemcilerin bağlantısını kes
  wss.clients.forEach((client) => {
    client.terminate();
  });

  // Sunucuyu kapat
  server.close(() => {
    logger.info("HTTP ve WebSocket sunucusu güvenli bir şekilde kapatıldı");
    logger.close(); // Logger temizliği
    process.exit(0);
  });

  // Eğer 5 saniye içinde kapanamazsa zorla kapat
  setTimeout(() => {
    logger.error("Sunucu zamanında kapatılamadı, zorla kapatılıyor");
    process.exit(1);
  }, 5000);
});
