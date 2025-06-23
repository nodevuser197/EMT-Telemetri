import "../utils/tcpClient.js";
import chalk from "chalk";

var client;
const tcpFunctions = {
  tcpOneShot: function (hostAddress, hostPort, data) {
    client = new Client(hostAddress, hostPort);
    client.connect();
    client.sendData(data);
    client.tcpSocket.end();
    client = undefined;
  },
  tcpMoreThanOne: function (hostAddress, hostPort, dataSet, size, interval) {
    client = new Client(hostAddress, hostPort);
    client.connect();
    let i = 0;
    const intervalId = setInterval(() => {
      if (i < size) {
        client.sendData(dataSet[i]);
        console.log("Data sent: " + dataSet[i]);
        i++;
      } else {
        clearInterval(intervalId);
        client.tcpSocket.end();
      }
    }, interval);
    client = undefined;
  },
  tcpListening: function (hostAddress, hostPort) {
    const client = new Client(hostAddress, hostPort);
    client.connect();
  },
  tcpClose: function () {
    client.tcpSocket.end();
    client = undefined;
  },
  tcpSelector: function (option) {
    switch (option) {
      case 1:
        break;
      case 2:
        break;
      case 3:
        break;
      case 4:
        break;
      default:
        console.log(chalk.red("Geçersiz seçenek, lütfen tekrar deneyin."));
        break;
    }
  },
};

export default tcpFunctions;
