import readline from "readline";
import chalk from "chalk";
import "./lib-test/tcpTester.js";
import tcpFunctions from "./lib-test/tcpTester.js";
import consoleMenu from "./utils/console.js";

// import { Client } from "./utils/tcpClient";
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const promptUser = () => {
  //clear console screen
  consoleMenu.main();
  rl.question(chalk.bold("Seçiminiz: "), (answer) => {
    switch (answer) {
      case "1":
        console.log(
          chalk.green("Konfigürasyon Dosyası Ayarlamak İçin Seçildi")
        );
        break;
      case "2":
        consoleMenu.tcpMenu();
        rl.question(chalk.bold("Test için bir seçenek girin: "), (answer) => {
          if (answer === "0") {
            promptUser();
            return;
          }
          tcpFunctions.tcpSelector(answer);
        });
        break;
      case "3":
        console.log(chalk.green("MQTT İşlemleri İçin Seçildi"));
        break;
      case "4":
        console.log(chalk.green("HTTP İşlemleri İçin Seçildi"));
        break;
      case "5":
        console.log(chalk.green("Websocket İşlemleri İçin Seçildi"));
        break;
      case "6":
        console.log(chalk.green("NMEA GNSS İşlemleri İçin Seçildi"));
        break;
      case "exit":
        console.log(chalk.red("Uygulamadan çıkılıyor..."));
        console.log(chalk.red("Teşekkürler..."));
        setTimeout(() => {
          console.clear();
        }, 2000); // Clear the console after 2 seconds
        rl.close();
        return;
      default:
        console.log(chalk.red("Geçersiz seçenek, lütfen tekrar deneyin."));
        promptUser();
        break;
    }
  });
};

promptUser();
