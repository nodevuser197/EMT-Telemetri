import net from "net";
const Client = class {
  // variables
  hostAddress;
  hostPort;
  tcpSocket;
  constructor(hostAddress, hostPort) {
    this.hostAddress = hostAddress;
    this.hostPort = hostPort;
  }
  // connect to server
  connect = () => {
    this.tcpSocket = new net.Socket();
    this.tcpSocket.connect(this.hostPort, this.hostAddress, () => {
      console.log("Connected to server");
    });
    this.tcpSocket.on("data", (data) => {
      console.log("Received Data" + data.toString());
    });
    this.tcpSocket.on("close", () => {
      console.log("Connection closed");
    });
  };
  // send data to server
  sendData = (data) => {
    this.tcpSocket.write(data);
  };
};

export default Client;
