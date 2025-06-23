const readline = require("readline");
let storedPackets = [];
let isConnected = false;

function showCommands() {
  console.log("\n=== Komutlar ===");
  console.log("0: Bağlantıyı kes ve veriyi depola");
  console.log("1: Bağlan ve depolanan verileri gönder");
  console.log("2: Tek paket gönder");
  console.log("3: 4 adet paket gönder (0xFD ile ayrılmış)");
  console.log("4: Manuel veri girişi");
  console.log("auto: Otomatik veri gönderimi başlat/durdur");
  console.log("help: Bu menüyü göster");
  console.log("exit: Çık");
  console.log("================\n");
}

function createExDataPack() {
  // Sabit değerlerle paket oluştur
  const speed = 0;
  const batteryVoltage = 62;
  const awaitkWh = 654;
  const spentedkWh = 11240;
  const batteryTemperature = 28;
  const current = 0.3;
  const motorTemperature = ((current * 10) & 0xff00) >> 8;
  const bmsTemperature = (current * 10) & 0x00ff;
  const segment = 7;
  const buffer = Buffer.alloc(10);
  buffer[0] = speed;
  buffer[1] = batteryVoltage;
  buffer.writeUInt16LE(awaitkWh, 2);
  buffer.writeUInt16LE(spentedkWh, 4);
  buffer[6] = batteryTemperature;
  buffer[7] = motorTemperature;
  buffer[8] = bmsTemperature;
  buffer[9] = segment;
  return buffer;
}

function connectToServer() {
  if (client) client.destroy();
  client = new net.Socket();
  client.connect(PORT, HOST, () => {
    console.log(`✅ Connected to server at ${HOST}:${PORT}`);
    isConnected = true;
    if (storedPackets.length > 0) {
      console.log(
        `📦 ${storedPackets.length} adet depolanmış paket bulundu, gönderiliyor...`
      );
      sendStoredPackets();
    }
  });
  client.on("data", (data) => {
    console.log(`📥 Server response: ${data.toString()}`);
  });
  client.on("close", () => {
    console.log("❌ Connection closed");
    isConnected = false;
  });
  client.on("error", (err) => {
    console.error(`🚫 Client error: ${err.message}`);
    isConnected = false;
  });
}

function sendSinglePacket() {
  if (!isConnected) {
    console.log("❌ Bağlantı yok! Paket depolanıyor...");
    const packet = createExDataPack();
    storedPackets.push(packet);
    console.log(
      `📦 Paket depolandı. Toplam depolanan: ${storedPackets.length}`
    );
    return;
  }
  const data = createExDataPack();
  console.log("📤 Sending single packet:", Array.from(data));
  client.write(data);
}

function sendMultiplePackets(count = 4) {
  if (!isConnected) {
    console.log("❌ Bağlantı yok! Paketler depolanıyor...");
    for (let i = 0; i < count; i++) {
      const packet = createExDataPack();
      storedPackets.push(packet);
    }
    console.log(
      `📦 ${count} adet paket depolandı. Toplam depolanan: ${storedPackets.length}`
    );
    return;
  }
  const packets = [];
  for (let i = 0; i < count; i++) {
    packets.push(createExDataPack());
  }
  const combinedBuffer = Buffer.alloc(count * 10 + (count - 1));
  let offset = 0;
  packets.forEach((packet, index) => {
    packet.copy(combinedBuffer, offset);
    offset += 10;
    if (index < packets.length - 1) {
      combinedBuffer[offset] = 0xfd;
      offset += 1;
    }
  });
  console.log(
    `📤 Sending ${count} packets with separators (${combinedBuffer.length} bytes):`,
    combinedBuffer.toString("hex")
  );
  client.write(combinedBuffer);
}

function sendStoredPackets() {
  if (!isConnected || storedPackets.length === 0) return;
  storedPackets.forEach((packet) => {
    client.write(packet);
  });
  console.log(`📤 ${storedPackets.length} depolanmış paket gönderildi.`);
  storedPackets = [];
}

// Komut satırı arayüzü
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
showCommands();
rl.on("line", (input) => {
  if (input === "0") {
    if (client) client.destroy();
    isConnected = false;
    console.log("Bağlantı kesildi, veri depolanacak.");
  } else if (input === "1") {
    connectToServer();
  } else if (input === "2") {
    sendSinglePacket();
  } else if (input === "3") {
    sendMultiplePackets(4);
  } else if (input === "help") {
    showCommands();
  } else if (input === "exit") {
    rl.close();
    if (client) client.destroy();
    process.exit(0);
  } else {
    console.log("Bilinmeyen komut. 'help' yazıp komutları görebilirsin.");
  }
});
const net = require("net");
let client = new net.Socket();
const PORT = 4000;
const HOST = "92.249.61.131";

// Paket değerleri
const speed = 0;
const batteryVoltage = 62;
const awaitkWh = 654; // 2 byte
const spentedkWh = 11240; // 2 byte
const batteryTemperature = 28;
const current = 0.3;
const motorTemperature = ((current * 10) & 0xff00) >> 8; // 188
const bmsTemperature = (current * 10) & 0x00ff; // 194
const segment = 7;

// Paket oluştur
const buffer = Buffer.alloc(10);
buffer[0] = speed;
buffer[1] = batteryVoltage;
buffer.writeUInt16LE(awaitkWh, 2);
buffer.writeUInt16LE(spentedkWh, 4);
buffer[6] = batteryTemperature;
buffer[7] = motorTemperature;
buffer[8] = bmsTemperature;
buffer[9] = segment;

client.connect(PORT, HOST, () => {
  console.log("Bağlandı, paket gönderiliyor...");
  client.write(buffer);
});

client.on("data", (data) => {
  console.log("Sunucudan gelen:", data.toString());
});

client.on("close", () => {
  console.log("Bağlantı kapatıldı.");
});

// ...existing code...
function sendStoredPackets() {
  if (!isConnected) {
    console.log("❌ Bağlantı yok!");
    return;
  }

  if (storedPackets.length === 0) {
    console.log("📦 Depolanmış paket yok.");
    return;
  }

  console.log(
    `📤 ${storedPackets.length} adet depolanmış paket gönderiliyor...`
  );

  if (storedPackets.length === 1) {
    // Tek paket
    client.write(storedPackets[0]);
    console.log("✅ Tek paket gönderildi.");
  } else {
    // Çoklu paket - 0xFD ile birleştir
    const totalSize = storedPackets.length * 10 + (storedPackets.length - 1);
    const combinedBuffer = Buffer.alloc(totalSize);
    let offset = 0;

    storedPackets.forEach((packet, index) => {
      packet.copy(combinedBuffer, offset);
      offset += 10;

      // Son paket değilse 0xFD ekle
      if (index < storedPackets.length - 1) {
        combinedBuffer[offset] = 0xfd;
        offset += 1;
      }
    });

    console.log(
      `📤 ${storedPackets.length} paket 0xFD ile birleştirilerek gönderiliyor (${totalSize} bytes):`,
      combinedBuffer.toString("hex")
    );
    client.write(combinedBuffer);
    console.log("✅ Çoklu paket gönderildi.");
  }

  // Depolanmış paketleri temizle
  storedPackets = [];
  console.log("🧹 Depolanmış paketler temizlendi.");
}

// Bağlantıyı kes ve veri depola
function disconnectAndStore() {
  if (isConnected && client) {
    console.log("🔌 Bağlantı kesiliyor...");

    // Birkaç paket depola
    const packetsToStore = 3 + Math.floor(Math.random() * 5); // 3-7 paket
    for (let i = 0; i < packetsToStore; i++) {
      storedPackets.push(createExDataPack());
    }

    console.log(
      `📦 ${packetsToStore} adet paket depolandı. Toplam: ${storedPackets.length}`
    );
    client.destroy();
  } else {
    console.log("❌ Zaten bağlı değil!");
  }
}

// Komut bekle
function askForCommand() {
  rl.question("\nKomut gir (help: yardım): ", (answer) => {
    const command = answer.trim().toLowerCase();

    switch (command) {
      case "0":
        disconnectAndStore();
        break;
      case "1":
        if (!isConnected) {
          console.log("🔄 Bağlanıyor...");
          connectToServer();
        } else {
          sendStoredPackets();
        }
        break;
      case "2":
        sendSinglePacket();
        break;
      case "3":
        sendMultiplePackets(4);
        break;
      case "help":
        showCommands();
        break;
      case "exit":
        if (client) client.destroy();
        rl.close();
        process.exit(0);
        break;
      default:
        console.log("❓ Bilinmeyen komut. 'help' yazın.");
    }

    askForCommand();
  });
}

// Başlangıç
setTimeout(() => {
  showCommands();
  askForCommand();
}, 1000);
