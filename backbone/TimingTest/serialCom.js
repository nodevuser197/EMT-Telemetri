const readline = require("readline");
const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");

const DEBUG = true; // Debug mesajlarını kontrol eden flag
const ASK = false; // Kontrol mesajlarını kontrol eden flag

// Seri port yapılandırması
const port = new SerialPort({
  path: "COM54", // Windows'ta COM3, Linux'ta /dev/ttyUSB0 olabilir
  baudRate: 115200,
  dataBits: 8,
  stopBits: 1,
  parity: "none",
  flowControl: false,
});

// Debug için veri dinleyicisi güncellendi
port.on("data", (data) => {
  if (DEBUG) {
    const hexData = Array.from(data)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(" ");
    console.log("Raw data received (HEX):", hexData);
    console.log("Raw data received (ASCII):", data.toString());
  }
});

// Parser'ı yeniden yapılandırma - delimiter değiştirildi
const parser = port.pipe(
  new ReadlineParser({
    delimiter: "\r\n",
    encoding: "ascii",
    includeDelimiter: true, // CR-LF karakterlerini dahil et
  })
);

// Debug için parser dinleyicisi
parser.on("data", (line) => {
  if (!DEBUG) {
    console.log("Parsed data:", line);
  }
});

// Kullanıcı girdisi için readline arayüzü
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Veri gönderme işlemi için Promise-based fonksiyon güncellendi
async function sendData(data) {
  console.log("AT Komutu gönderiliyor:", data);
  return new Promise((resolve, reject) => {
    if (DEBUG) console.log("AT Komutu gönderiliyor:", data);
    // AT komutunu gönderirken CR-LF ekle
    port.write(data + "\r\n", (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function sendDataByte(data) {
  console.log("AT Komutu gönderiliyor:", data);
  return new Promise((resolve, reject) => {
    if (DEBUG) console.log("AT Komutu gönderiliyor:", data);
    // AT komutunu gönderirken CR-LF ekle
    port.write(data, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

// Veri alma işlemi için Promise-based fonksiyon
async function receiveData(timeout = 100000) {
  let receivedData = "";

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (receivedData && DEBUG) {
        // Ham veriyi hex'e çevir
        const buffer = Buffer.from(receivedData);
        const hexData = Array.from(buffer)
          .map((b) => b.toString(16).padStart(2, "0"))
          .join(" ");

        console.log("Zaman aşımı - Alınan ham veri (HEX):", hexData);
        console.log(
          "Zaman aşımı - Alınan ham veri:",
          JSON.stringify(receivedData)
        ); // Özel karakterleri görmek için
      }
      parser.removeListener("data", dataHandler);
      resolve(receivedData || "Zaman aşımı");
    }, timeout);

    const dataHandler = (data) => {
      // Her satırı ayrı ayrı işle
      if (data.startsWith("\r\n")) {
        data = data.slice(2); // Baştaki \r\n'i kaldır
      }
      receivedData += data;

      if (DEBUG) {
        // Debug için hex ve özel karakter gösterimi
        const buffer = Buffer.from(data);
        const hexData = Array.from(buffer)
          .map((b) => b.toString(16).padStart(2, "0"))
          .join(" ");
        console.log("Gelen veri (HEX):", hexData);
        console.log("Gelen veri (Raw):", JSON.stringify(data));
      }

      // AT komut yanıtı tamamlandı mı kontrol et
      if (
        receivedData.includes("OK\r\n") ||
        receivedData.includes("ERROR\r\n")
      ) {
        clearTimeout(timer);
        parser.removeListener("data", dataHandler);

        if (DEBUG) {
          const finalHex = Array.from(Buffer.from(receivedData))
            .map((b) => b.toString(16).padStart(2, "0"))
            .join(" ");
          console.log("Tamamlanan veri (HEX):", finalHex);
          console.log("Tamamlanan veri (Raw):", JSON.stringify(receivedData));
        }

        resolve(receivedData);
      }
    };

    parser.on("data", dataHandler);
  });
}

// Asenkron komut işleme fonksiyonu

// Port açıldığında
port.on("open", () => {
  console.log("Seri port bağlantısı açıldı");
});

// Hata durumunda
port.on("error", (err) => {
  console.error("Seri port hatası:", err);
});
module.exports = { sendData, receiveData, sendDataByte };
