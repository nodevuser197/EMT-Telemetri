<template>
  <div id="app">
    <!-- Ana Uygulama -->
    <aside>
      <div class="nav-container">
        <img src="@/assets/logo_siyah.png" alt="Tetra Logo" class="logo" />
        <nav>
          <router-link to="/" class="nav-icon">
            <span class="material-symbols-outlined">home</span>
          </router-link>
        </nav>
      </div>

      <!-- Demo rozeti — canlı sunucu çevrimdışı -->
      <div class="demo-badge" title="Canlı sunucu çevrimdışı — simüle veri">
        <span class="demo-dot"></span>
        DEMO
      </div>

      <div class="theme-container">
        <button @click="toggleTheme" class="theme-toggle">
          <div class="nav-icon">
            <span
              class="material-symbols-outlined"
              :style="{ color: theme === 'dark' ? '#ffffff' : '#000000' }"
            >
              {{ theme === "dark" ? "light_mode" : "dark_mode" }}
            </span>
          </div>
        </button>
      </div>
    </aside>
    <main>
      <router-view />
    </main>
  </div>
</template>
<script>
import { reactive } from "vue";

export default {
  name: "App",
  // In App.vue, modify the data() function
  data() {
    return {
      theme: "light",
      inputToken: "",
      errorMessage: "",
      isAuthenticated: false,
      validToken: "temt2025", // Gerçek uygulamada bu değeri burada tutmamak gerekir
      // WebSocket ile ilgili veri alanları
      socket: null,
      isConnected: false,
      socketMessages: [],
      socketError: null,
      reconnectAttempts: 0,
      maxReconnectAttempts: 5,
      reconnectTimeout: null,
      wsUrl: "wss://socket.revoltt3.com", // WebSocket bağlantı adresi - gerçek adresle değiştirin
      // Kayıt durumu
      isRecording: false,
      currentFilename: null,

      // Maximum number of messages to keep in memory
      MAX_SAVE_SIZE: 200,

      // Reaktif websocket verisi - Vue 3 syntax ile
      reactiveSocketData: reactive({
        messages: [],
        isConnected: false,
        error: null,
        isRecording: false,
        filename: null,
        maxSize: 200, // Maximum messages to store
      }),
    };
  },
  provide() {
    // Alt bileşenlere reaktif verileri sağla
    return {
      socketData: this.reactiveSocketData,
      sendSocketMessage: this.sendSocketMessage,
      startRecording: this.startRecording,
      stopRecording: this.stopRecording,
      maxSaveSize: this.MAX_SAVE_SIZE, // Expose the max size to components
    };
  },
  mounted() {
    document.body.className = this.theme;
    // Canlı sunucu çevrimdışı — gömülü demo: simüle telemetri akışını başlat
    this.startDemo();
  },
  beforeUnmount() {
    if (this.demoTimer) clearInterval(this.demoTimer);
  },
  methods: {
    toggleTheme() {
      this.theme = this.theme === "dark" ? "light" : "dark";
      document.body.className = this.theme;
    },

    // Gömülü demo simülatörü — gerçek WebSocket akışını taklit eder.
    // Araç tarafının ürettiği telemetri paketlerini yumuşak bir
    // rastgele yürüyüşle üretip reaktif mesaj kuyruğuna basar.
    startDemo() {
      this.isConnected = true;
      this.reactiveSocketData.isConnected = true;
      const s = {
        speed: 0, soc: 86, awaitW: 4200, spentW: 1300,
        seg: 0, bTemp: 31, current: 0, gear: 0, tick: 0,
      };
      this.demoTimer = setInterval(() => {
        s.tick++;
        if (s.tick % 240 === 0) s.gear = Math.random() < 0.5 ? 2 : 3;
        else if (s.tick % 80 === 0) s.gear = 0;

        if (s.gear === 0) {
          s.speed += (Math.random() - 0.42) * 6;
          s.current = Math.max(0, s.speed * 0.7 + (Math.random() - 0.5) * 14);
          s.soc -= 0.012;
          s.spentW += 2;
        } else {
          s.speed *= 0.86;
          s.current = s.gear === 3 ? 22 : 0;
          if (s.gear === 3) s.soc += 0.02;
        }
        s.speed = Math.max(0, Math.min(118, s.speed));
        s.soc = Math.max(4, Math.min(100, s.soc));
        s.bTemp += (Math.random() - 0.5) * 0.4 + (s.gear === 0 ? 0.04 : -0.02);
        s.bTemp = Math.max(24, Math.min(58, s.bTemp));
        s.awaitW = Math.max(0, s.awaitW - (s.gear === 0 ? 1 : 0));
        if (s.tick % 28 === 0) s.seg = (s.seg + 1) % 27;

        const value = {
          speed: Math.round(s.speed),
          batteryVoltage: Math.round(72 + (s.soc / 100) * 26),
          awaitkWh: Math.round(s.awaitW),
          spentedkWh: Math.round(s.spentW),
          batteryTemperature: Math.round(s.bTemp),
          motorTemperature: Math.round(Math.abs(s.current)),
          bmsTemperature: Math.round(s.soc),
          segment: s.seg,
          gear: s.gear,
        };
        const msg = {
          type: "telemetry",
          value,
          timestamp: new Date().toISOString(),
        };
        this.reactiveSocketData.messages.push(msg);
        if (
          this.reactiveSocketData.messages.length >
          this.reactiveSocketData.maxSize
        ) {
          this.reactiveSocketData.messages =
            this.reactiveSocketData.messages.slice(
              -this.reactiveSocketData.maxSize
            );
        }
      }, 120);
    },
    validateToken() {
      if (this.inputToken === this.validToken) {
        this.isAuthenticated = true;
        this.errorMessage = "";
        localStorage.setItem("temtAuthenticated", "true");
      } else {
        this.errorMessage = "Geçersiz token. Lütfen tekrar deneyin.";
      }
    },
    checkAuthentication() {
      const authStatus = localStorage.getItem("temtAuthenticated");
      if (authStatus === "true") {
        this.isAuthenticated = true;
      }
    },
    logout() {
      this.isAuthenticated = false;
      localStorage.removeItem("temtAuthenticated");
    },

    // WebSocket ile ilgili metodlar
    connectWebsocket() {
      try {
        this.socket = new WebSocket(this.wsUrl);

        this.socket.onopen = () => {
          console.log("WebSocket bağlantısı kuruldu");
          this.isConnected = true;
          this.socketError = null;
          this.reconnectAttempts = 0;

          // Reaktif veriyi güncelle
          this.reactiveSocketData.isConnected = true;
          this.reactiveSocketData.error = null;

          // Bağlantı kurulduktan sonra kayıt durumunu sorgula
          this.checkRecordingStatus();
        };

        // In App.vue, update the WebSocket onmessage handler

        this.socket.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            // İlk önce lokal state'i güncelle
            this.socketMessages.push(message);
            // Lokal state array boyutunu sınırla
            if (this.socketMessages.length > this.MAX_SAVE_SIZE) {
              this.socketMessages = this.socketMessages.slice(
                -this.MAX_SAVE_SIZE
              );
            }

            // Sonra reaktif veriyi güncelle - Vue 3'te reactive objeleri doğrudan değiştirebiliriz
            this.reactiveSocketData.messages.push(message);

            // Belirli bir sayıdan sonra eski mesajları temizle (performans için)
            if (
              this.reactiveSocketData.messages.length >
              this.reactiveSocketData.maxSize
            ) {
              this.reactiveSocketData.messages =
                this.reactiveSocketData.messages.slice(
                  -this.reactiveSocketData.maxSize
                );
            }

            // Kayıt durumu cevabını kontrol et
            if (message.type === "recordStatus") {
              this.isRecording = message.recording;
              this.currentFilename = message.filename;

              // Reaktif veriyi güncelle
              this.reactiveSocketData.isRecording = message.recording;
              this.reactiveSocketData.filename = message.filename;

              console.log(
                "Kayıt durumu güncellendi:",
                message.recording,
                "Dosya:",
                message.filename
              );
            }
          } catch (error) {
            console.error("WebSocket mesaj işleme hatası:", error);
            this.socketMessages.push({
              raw: event.data,
              timestamp: new Date().toISOString(),
            });

            // Hata durumunda da reaktif veriyi güncelle
            this.reactiveSocketData.messages.push({
              raw: event.data,
              timestamp: new Date().toISOString(),
            });

            // Ensure we don't exceed max size for error messages too
            if (this.socketMessages.length > this.MAX_SAVE_SIZE) {
              this.socketMessages = this.socketMessages.slice(
                -this.MAX_SAVE_SIZE
              );
            }
            if (
              this.reactiveSocketData.messages.length >
              this.reactiveSocketData.maxSize
            ) {
              this.reactiveSocketData.messages =
                this.reactiveSocketData.messages.slice(
                  -this.reactiveSocketData.maxSize
                );
            }
          }
        };

        this.socket.onerror = (error) => {
          console.error("WebSocket hatası:", error);
          this.socketError = "Bağlantı hatası";
          this.reactiveSocketData.error = "Bağlantı hatası";
        };

        this.socket.onclose = (event) => {
          console.log(
            "WebSocket bağlantısı kapandı:",
            event.code,
            event.reason
          );
          this.isConnected = false;
          this.reactiveSocketData.isConnected = false;

          // Beklenmeyen bir kapanma ise yeniden bağlanmayı dene
          if (this.isAuthenticated && event.code !== 1000) {
            this.attemptReconnect();
          }
        };
      } catch (error) {
        console.error("WebSocket bağlantısı kurulamadı:", error);
        this.socketError = "Bağlantı kurulamadı";
        this.reactiveSocketData.error = "Bağlantı kurulamadı";
      }
    },

    disconnectWebsocket() {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.close(1000, "Kullanıcı tarafından kapatıldı");
      }
    },

    attemptReconnect() {
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 30000);

        console.log(
          `WebSocket yeniden bağlanma denemesi ${this.reconnectAttempts}/${this.maxReconnectAttempts}, ${delay}ms sonra`
        );

        this.reconnectTimeout = setTimeout(() => {
          if (this.isAuthenticated) {
            this.connectWebsocket();
          }
        }, delay);
      } else {
        console.error("Maksimum yeniden bağlanma denemesi aşıldı");
        this.socketError = "Bağlantı kurulamadı, lütfen sayfayı yenileyin";
      }
    },

    sendSocketMessage(message) {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        // Eğer string değilse JSON'a çevir
        const data =
          typeof message === "string" ? message : JSON.stringify(message);
        this.socket.send(data);
        return true;
      } else {
        console.error("WebSocket bağlantısı kapalı, mesaj gönderilemedi");
        return false;
      }
    },

    // WebSocket bağlantısını aç/kapat
    toggleWebSocket() {
      if (this.isConnected) {
        this.disconnectWebsocket();
      } else {
        this.connectWebsocket();
      }
    },

    // Test mesajı gönder
    sendTestMessage() {
      // const testMessage = {
      //   type: "test",
      //   message: "Bu bir test mesajıdır",
      //   timestamp: new Date().toISOString(),
      // };
      // if (this.sendSocketMessage(testMessage)) {
      //   console.log("Test mesajı gönderildi:", testMessage);
      // }
    },

    // Kayıt durumunu sorgula
    checkRecordingStatus() {
      const statusMessage = {
        type: "recordingStatus",
        action: "check",
        timestamp: new Date().toISOString(),
      };

      if (this.sendSocketMessage(statusMessage)) {
        console.log("Kayıt durumu sorgulandı");
      }
    },

    // Kayıt başlat - Sunucu tarafında kayıt başlatma komutu gönder
    startRecording() {
      const startMessage = {
        type: "recording",
        action: "start",
        timestamp: new Date().toISOString(),
      };

      if (this.sendSocketMessage(startMessage)) {
        console.log("Kayıt başlatma komutu gönderildi");
        // Not: isRecording durumu sunucudan gelen cevapla güncellenecek
      }
    },

    // Kayıt durdur - Sunucu tarafında kayıt durdurma komutu gönder
    stopRecording() {
      const stopMessage = {
        type: "recording",
        action: "stop",
        timestamp: new Date().toISOString(),
      };

      if (this.sendSocketMessage(stopMessage)) {
        console.log("Kayıt durdurma komutu gönderildi");
        // Not: isRecording durumu sunucudan gelen cevapla güncellenecek
      }
    },
  },
};
</script>

<style lang="scss">
:root {
  --main-color-dark: #dcd7c9;
  --main-color-light: #000000; /* İstediğiniz ikinci renk */
  --main-aside-dark: #3d0435;
  --main-aside-light: #dcd7c9;
  --main-button-dark-active: #4edc9c;
  --main-button-dark: #ffffff;
  --main-button-light-active: #2c3930;
  --main-button-light: #8d6749;
  --main-color-bg-ligt: #f5f5f5;
  --main-color-bg-dark: #000000;
}

body {
  transition: background-color 0.5s ease, color 0.5s ease;
  background-color: var(--body-bg);
}

body.dark {
  --main-color: var(--main-color-dark);
  --main-aside: var(--main-aside-dark);
  --main-button-active: var(--main-button-dark-active);
  --main-button: var(--main-button-dark);
  background-color: var(--main-color-bg-dark); /* Arka plan için */
}

body.light {
  --main-color: var(--main-color-light);
  --main-aside: var(--main-aside-light);
  --main-button-active: var(--main-button-light-active);
  --main-button: var(--main-button-light);
  background-color: var(--main-color-bg-ligt); /* Arka plan için */
}

#app {
  display: flex;
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: var(--main-color);
  height: 100vh;
  overflow: hidden;
  transition: color 0.5s ease;
}
* {
  margin: 0px 0px;
}

aside {
  width: 3vw;
  height: 100vh;
  background-color: var(--main-aside);
  padding: 20px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  transition: background-color 0.5s ease;
}

.nav-container {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.logo {
  width: 90%;
  margin-bottom: 20px;
}

nav {
  display: flex;
  flex-direction: column;
  gap: 20px;

  .nav-icon {
    font-size: 24px;
    color: var(--main-button);
    text-decoration: none;

    .material-symbols-outlined {
      font-variation-settings: "FILL" 0, "wght" 500, "GRAD" 0, "opsz" 178;
    }

    &.router-link-exact-active .material-symbols-outlined {
      font-variation-settings: "FILL" 1, "wght" 9000, "GRAD" 0, "opsz" 178;
      color: var(--main-button-active);
      text-shadow: 0 0 1px var(--main-button-active),
        0 0 90px var(--main-button-active), 0 0 90px var(--main-button-active),
        0 0 15px var(--main-button-active);
    }
  }
}

.demo-badge {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1px;
  color: var(--main-button);
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}
.demo-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: #e74c3c;
  animation: demo-pulse 1.6s infinite;
}
@keyframes demo-pulse {
  0% { box-shadow: 0 0 0 0 rgba(231, 76, 60, 0.5); }
  70% { box-shadow: 0 0 0 6px rgba(231, 76, 60, 0); }
  100% { box-shadow: 0 0 0 0 rgba(231, 76, 60, 0); }
}

.theme-container {
  margin-bottom: 40px;
}

.theme-toggle {
  background: none;
  border: none;
  cursor: pointer;
  color: #ffffff;

  .material-symbols-outlined {
    font-size: 24px;
  }
}

main {
  flex-grow: 1;
  padding: 1vh 1vw;
  overflow: auto;
}

/* Login Overlay Stilleri */
.login-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.login-container {
  background-color: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.5);
  width: 300px;
  text-align: center;

  h2 {
    color: #333;
    margin-bottom: 20px;
  }

  input {
    width: 100%;
    padding: 10px;
    margin-bottom: 15px;
    border: 1px solid #ccc;
    border-radius: 4px;
    box-sizing: border-box;
  }

  button {
    background-color: var(--main-aside-dark);
    color: white;
    padding: 10px 15px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    transition: background-color 0.3s;

    &:hover {
      background-color: darken(#3d0435, 10%);
    }
  }

  .error-message {
    color: red;
    margin-top: 10px;
    font-size: 14px;
  }
}

.login-logo {
  width: 60px;
  margin-bottom: 20px;
}

/* WebSocket Kontrol Butonları */
.websocket-controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.websocket-button {
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;

  .material-symbols-outlined {
    font-size: 24px;
    color: var(--main-button);
  }

  &.connected .material-symbols-outlined {
    color: #2c3930;
  }

  &:hover {
    background-color: rgba(255, 255, 255, 0.1);
  }
}

.test-button {
  .material-symbols-outlined {
    font-size: 20px;
  }

  &:hover .material-symbols-outlined {
    color: #2c3930;
  }
}

/* Kayıt Butonları */
.record-button {
  .material-symbols-outlined {
    color: #ff0000;
    font-size: 20px;
  }

  &:hover .material-symbols-outlined {
    color: #ff3333;
  }
}

.stop-button {
  .material-symbols-outlined {
    color: #ff0000;
    font-size: 20px;
  }

  &:hover .material-symbols-outlined {
    color: #ff3333;
  }
}
</style>
