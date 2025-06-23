const WebSocket = require("ws");
const { sendData, sendDataByte, receiveData } = require("./serialCom");

// WebSocket bağlantı bilgileri
const wsUrl = "ws://socket.iotpanelim.net";

// Test parametreleri
const TEST_COUNT = 10; // Toplam test sayısı
const DATA_SIZE = 10; // Gönderilecek veri paketi boyutu (byte)

// C dilindeki exDataPack yapısı için veri oluşturma fonksiyonu
function generateRandomDataPack() {
  // Rastgele değerler ile veri paketi oluştur
  const dataPack = Buffer.alloc(DATA_SIZE);

  // speed: 0-255 arası rastgele değer
  dataPack[0] = Math.floor(Math.random() * 256);

  // batteryVoltage: 0-255 arası rastgele değer
  dataPack[1] = Math.floor(Math.random() * 256);

  // awaitkWh: 0-65535 arası rastgele değer (2 byte)
  const awaitkWh = Math.floor(Math.random() * 65536);
  dataPack[2] = awaitkWh & 0xff;
  dataPack[3] = (awaitkWh >> 8) & 0xff;

  // spentedkWh: 0-65535 arası rastgele değer (2 byte)
  const spentedkWh = Math.floor(Math.random() * 65536);
  dataPack[4] = spentedkWh & 0xff;
  dataPack[5] = (spentedkWh >> 8) & 0xff;

  // batteryTemperature: 0-255 arası rastgele değer
  dataPack[6] = Math.floor(Math.random() * 256);

  // motorTemperature: 0-255 arası rastgele değer
  dataPack[7] = Math.floor(Math.random() * 256);

  // bmsTemperature: 0-255 arası rastgele değer
  dataPack[8] = Math.floor(Math.random() * 256);

  // segment: 0-255 arası rastgele değer
  dataPack[9] = Math.floor(Math.random() * 256);

  return dataPack;
}

// Test işlemi
async function runTest() {
  console.log("Test başlıyor...");

  // WebSocket bağlantısını kur
  const ws = new WebSocket(wsUrl);

  // Sonuçları depolamak için dizi
  const testResults = [];
  let testIndex = 0;

  // WebSocket bağlantı işleyici
  return new Promise((resolve) => {
    ws.on("open", async () => {
      console.log("WebSocket bağlantısı kuruldu");

      // Test döngüsü
      while (testIndex < TEST_COUNT) {
        console.log(`\n----- Test ${testIndex + 1}/${TEST_COUNT} -----`);

        // AT+QISEND komutunu gönder
        await sendData(`AT+QISEND=0,${DATA_SIZE}`);

        // Komut yanıtını al
        let response = await receiveData(5000);
        console.log("AT+QISEND yanıtı:", response);

        if (response.includes(">")) {
          // Rastgele veri paketi oluştur
          const dataPack = generateRandomDataPack();
          console.log("Gönderilecek veri paketi:", dataPack);

          // Süre ölçümü başlat
          const startTime = Date.now();

          // Veri paketini gönder (CR/LF olmadan)
          await sendDataByte(dataPack);

          // WebSocket yanıtını bekle
          await new Promise((resolveWs) => {
            const wsHandler = (data) => {
              // Süre ölçümü bitir
              const endTime = Date.now();
              const duration = endTime - startTime;

              console.log("WebSocket yanıtı alındı:", data);
              console.log(`Test ${testIndex + 1} süresi: ${duration} ms`);

              // Sonucu kaydet
              testResults.push(duration);

              // Event listener'ı kaldır
              ws.removeListener("message", wsHandler);
              resolveWs();
            };

            // WebSocket veri dinleyicisi ekle
            ws.on("message", wsHandler);

            // Zaman aşımı (20 saniye)
            setTimeout(() => {
              ws.removeListener("message", wsHandler);
              console.log("WebSocket yanıt zaman aşımı!");
              testResults.push(null); // Başarısız test için null ekle
              resolveWs();
            }, 20000);
          });

          testIndex++;
        } else {
          console.error("AT+QISEND komutu başarısız oldu!");
        }
      }

      // Tüm testler tamamlandı
      ws.close();

      // Test sonuçlarını hesapla ve göster
      const validResults = testResults.filter((r) => r !== null);
      if (validResults.length > 0) {
        const totalTime = validResults.reduce((sum, time) => sum + time, 0);
        const averageTime = totalTime / validResults.length;

        console.log("\n----- Test Sonuçları -----");
        console.log(
          `Toplam başarılı test: ${validResults.length}/${TEST_COUNT}`
        );
        console.log(`Ortalama işlem süresi: ${averageTime.toFixed(2)} ms`);

        // Detaylı sonuçlar
        validResults.forEach((time, idx) => {
          console.log(`Test ${idx + 1}: ${time} ms`);
        });
      } else {
        console.log("\nHiçbir test başarıyla tamamlanamadı!");
      }

      resolve();
    });

    ws.on("error", (error) => {
      console.error("WebSocket bağlantı hatası:", error);
      resolve();
    });
  });
}

// Ana fonksiyon
async function main() {
  try {
    await runTest();
  } catch (error) {
    console.error("Test sırasında hata oluştu:", error);
  } finally {
    process.exit();
  }
}

// Programı başlat
main();
