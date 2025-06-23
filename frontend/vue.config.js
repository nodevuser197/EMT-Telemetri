const { defineConfig } = require("@vue/cli-service");

module.exports = defineConfig({
  transpileDependencies: true,
  // Portföy host'unda /telemetri/ altından servis ediliyor
  publicPath: process.env.NODE_ENV === "production" ? "/telemetri/" : "/",
  pages: {
    index: {
      entry: "src/main.js",
      title: "Tetra EMT — Telemetri",
    },
  },
});
