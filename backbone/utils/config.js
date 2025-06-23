//open json file
//if json file not empty, read json file
//if json file empty, write default config
//if json file not exist, create json file

const fs = require("fs");
const path = require("path");

const tcpConfigPath = path.join(__dirname, "../config/tcpConfig.json");
const mqttConfigPath = path.join(__dirname, "../config/mqttConfig.json");
const httpConfigPath = path.join(__dirname, "../config/httpConfig.json");
const wsConfigPath = path.join(__dirname, "../config/wsConfig.json");
const nmeaConfigPath = path.join(__dirname, "../config/nmeaConfig.json");
const lteConfigPath = path.join(__dirname, "../config/lteConfig.json");

const defaultTcpConfig = {
  hostadress: "localhost",
  hostport: 3000,
  data: "",
};
