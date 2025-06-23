const readline = require("readline");
const { sendData, receiveData, sendDataByte } = require("./serialCom.js");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function showMenu() {
  console.log("\nBC92 Konfiguratör");
  console.log("1. BC92 Yeniden Başlat");
  console.log("2. BC92 İnternete Bağla");
  console.log("3. BC92 İnternet Bağlantısını Sorgula");
  console.log("4. TCP Bağlantısı Kur");
  console.log("5. TCP Bağlantısını Örnek Veri ile Test Et");
  console.log("6. TCP Bağlantısını Kapat");
  console.log("7. Çıkış");
  console.log("Lütfen bir seçenek giriniz (1-7):");
}

async function processChoice(choice) {
  const numChoice = parseInt(choice);

  if (isNaN(numChoice) || numChoice < 1 || numChoice > 7) {
    console.log("Geçersiz seçim! Lütfen 1-7 arası bir sayı giriniz.");
    showMenu();
    return;
  }

  switch (choice) {
    case "1":
      console.log("BC92 Yeniden Başlatılıyor...");
      sendData("AT+CFUN=1,1");
      //   try {
      //     const response = await receiveData();
      //     console.log("Alınan veri:", response);
      //   } catch (error) {
      //     console.error("Veri okuma hatası:", error.message);
      //   }
      break;
    case "2":
      console.log("BC92 İnternete Bağlanıyor...");
      sendData('AT+CGDCONT=1,"IP","internet"');
      //300ms delay
      await new Promise((resolve) => setTimeout(resolve, 300));
      sendData("AT+CGACT=1,1");

      break;
    case "3":
      console.log("BC92 İnternet Bağlantısı Sorgulanıyor...");
      sendData("AT+CGDCONT?");
      break;
    case "4":
      console.log("TCP Bağlantısı Kuruluyor...");
      sendData('AT+QIOPEN=1,0,"TCP","80.253.246.47",8062,0,1');
      break;
    case "5":
      console.log("TCP Bağlantısı Test Ediliyor...");
      //23.10 değerini 4 bytelık big endian şifrelemeye sahip şekilde oluşturur
      const testSorgu = Buffer.alloc(4);
      testSorgu.writeFloatBE(23.1, 0);
      sendData("AT+QISEND=0," + 4);
      //asenkron bir bekleme gerçekleştirir
      await new Promise((resolve) => setTimeout(resolve, 300));
      sendDataByte(testSorgu);
      console.log("Test verisi gönderiliyor...");
      break;
    case "6":
      console.log("TCP Bağlantısı Kapatılıyor...");
      break;
    case "7":
      console.log("Program sonlandırılıyor...");
      rl.close();
      return;
  }

  setTimeout(() => {
    showMenu();
  }, 1000);
}

showMenu();
rl.on("line", (input) => {
  processChoice(input.trim());
});
