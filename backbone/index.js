//20 tane 4.20 ile 3.70 arasında random sayı üretip bunların big endian şeklinde 4 byte char gösteremini datasetbin dosyasına kaydet
import fs from "fs";
import path from "path";

function randomFloat(min, max) {
  return Math.random() * (max - min) + min;
}
const cellvoltages = [
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
  randomFloat(3.7, 4.2),
];

const cellTemperatures = [
  randomFloat(20, 50),
  randomFloat(20, 50),
  randomFloat(20, 50),
  randomFloat(20, 50),
  randomFloat(20, 50),
];

const __dirname = path.resolve(
  path.dirname(decodeURI(new URL(import.meta.url).pathname)).substring(1)
);
const datasetbinDir = path.join(__dirname, "./", "datasetbin");

// datasetbin dizini yoksa oluştur
if (!fs.existsSync(datasetbinDir)) {
  fs.mkdirSync(datasetbinDir, { recursive: true });
}

// const datasetbinPath = path.join(datasetbinDir, "dataset.bin");
// const datasettxtPath = path.join(datasetbinDir, "dataset.txt");
// const datasetbin = fs.createWriteStream(datasetbinPath, { flags: "w" });
// const datasettxt = fs.createWriteStream(datasettxtPath, { flags: "w" });
//encode float to 4 byte char
function encodeFloat(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeFloatBE(value, 0);
  return buffer;
}
// for (let i = 0; i < cellvoltages.length; i++) {
//   datasetbin.write(encodeFloat(cellvoltages[i]));
//   datasettxt.write(cellvoltages[i] + "\n");
// }
// for (let i = 0; i < cellTemperatures.length; i++) {
//   datasetbin.write(encodeFloat(cellTemperatures[i]));
//   datasettxt.write(cellTemperatures[i] + "\n");
// }
// 100 kere oluşturulan random sayıları multiData.bin dosyasına yazdır
const multiDataPath = path.join(datasetbinDir, "multiData.bin");
const multiDataTxtPath = path.join(datasetbinDir, "multiData.txt");
const multiData = fs.createWriteStream(multiDataPath, { flags: "w" });
const multiDataTxt = fs.createWriteStream(multiDataTxtPath, { flags: "w" });
for (let i = 0; i < 10000; i++) {
  //cellvoltages dizisinin sayılarını randomlaştır
  cellvoltages.forEach((_, index) => {
    cellvoltages[index] = randomFloat(3.7, 4.2);
  });
  cellTemperatures.forEach((_, index) => {
    cellTemperatures[index] = randomFloat(20, 50);
  });
  //kaçıncı tekrarda olduğunu yazdır
  multiDataTxt.write("Data Set " + i + "\n");
  //i sayısını 16 bitlik integer char olarak yazdır
  //   const buffer = Buffer.alloc(2);
  //   buffer.writeUInt16BE(i, 0);
  //   multiData.write(buffer);
  for (let i = 0; i < cellvoltages.length; i++) {
    multiData.write(encodeFloat(cellvoltages[i]));
    multiDataTxt.write(cellvoltages[i] + "\n");
  }
  for (let i = 0; i < cellTemperatures.length; i++) {
    multiData.write(encodeFloat(cellTemperatures[i]));
    multiDataTxt.write(cellTemperatures[i] + "\n");
  }
}
