import chalk from "chalk";

const displayAsciiArt = (art) => {
  const lines = art.split("\n");
  const maxLength = Math.max(...lines.map((line) => line.length));
  const scaleFactor = 2; // Adjust the scale factor as needed

  lines.forEach((line) => {
    let scaledLine = "";
    for (let char of line) {
      scaledLine += char.repeat(scaleFactor);
    }
    const ascii = scaledLine.padEnd(maxLength * scaleFactor);
    console.log(chalk.bold(ascii));
  });
};

const asciiArt = `
    dBBBBBBP dBBBP  dBBBBBBP dBBBBBb dBBBBBb 
                                 dBP      BB 
     dBP   dBBP      dBP     dBBBBK'  dBP BB 
    dBP   dBP       dBP     dBP  BB  dBP  BB 
   dBP   dBBBBP    dBP     dBP  dB' dBBBBBBB 
  `;

const consoleMenu = {
  main: function () {
    console.clear();
    displayAsciiArt(asciiArt);
    console.log(chalk.bold("Lütfen bir seçenek girin:"));
    console.log(
      chalk.bold("Konfigürasyon Dosyası Ayarlamak İçin: ") + chalk.blue("1")
    );
    console.log(chalk.bold("TCP İşlemleri İçin: ") + chalk.blue("2"));
    console.log(chalk.bold("MQTT İşlemleri İçin: ") + chalk.blue("3"));
    console.log(chalk.bold("HTTP İşlemleri İçin: ") + chalk.blue("4"));
    console.log(chalk.bold("Websocket İşlemleri İçin: ") + chalk.blue("5"));
    console.log(chalk.bold("NMEA GNSS İşlemleri İçin: ") + chalk.blue("6"));
    console.log(chalk.bold('Çıkmak için "exit" yazın.'));
  },
  tcpMenu: function () {
    console.clear();
    displayAsciiArt(asciiArt);
    console.log(chalk.green("TCP İşlemleri İçin Seçildi"));
    console.log(chalk.greenBright("TCP İşlemleri İçin Seçenekler:"));
    console.log(chalk.greenBright("Geri Dönüş İçin: ") + chalk.blue("0"));
    console.log(
      chalk.greenBright("Tek Seferlik TCP İşlemi İçin: ") + chalk.blue("1")
    );
    console.log(chalk.greenBright("Çoklu TCP İşlemi İçin: ") + chalk.blue("2"));
    console.log(chalk.greenBright("Dinleme İçin: ") + chalk.blue("3"));
    console.log(chalk.greenBright("Kapatma İçin: ") + chalk.blue("4"));
  },
};

export default consoleMenu;
