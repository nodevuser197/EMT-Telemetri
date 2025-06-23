<template>
  <div class="terminal-container">
    <div class="panel-header">
      <h2>{{ isRecording ? "Canlı Kayıt İzleme" : "Telemetri Verileri" }}</h2>
      <div class="panel-actions">
        <button
          v-if="liveMessages.length > 0"
          @click="$emit('clear')"
          class="action-button"
        >
          <span class="material-symbols-outlined">delete_sweep</span>
        </button>

        <!-- Auto-refresh toggle button -->
        <button
          v-if="isRecording"
          @click="toggleAutoRefresh"
          class="action-button"
          :class="{ 'active-toggle': autoRefreshEnabled }"
          :title="
            autoRefreshEnabled
              ? 'Otomatik Yenileme Açık'
              : 'Otomatik Yenileme Kapalı'
          "
        >
          <span class="material-symbols-outlined">
            {{ autoRefreshEnabled ? "sync" : "sync_disabled" }}
          </span>
        </button>
      </div>
    </div>

    <div class="terminal-filter">
      <input
        type="text"
        v-model="terminalSearch"
        placeholder="Terminal içinde ara..."
        class="search-input"
      />

      <!-- Last update timestamp and refresh button -->
      <div class="refresh-status" v-if="isRecording">
        <span v-if="lastUpdated"
          >Son güncelleme: {{ formatLastUpdated(lastUpdated) }}</span
        >
        <button
          @click="fetchLatestData"
          class="refresh-button"
          :class="{ refreshing: isRefreshing }"
        >
          <span class="material-symbols-outlined">refresh</span>
        </button>
      </div>
    </div>

    <div class="terminal-view" ref="terminalView">
      <div v-if="filteredLiveMessages.length === 0" class="no-data-message">
        <span class="material-symbols-outlined">info</span>
        <p>Henüz veri yok. Kayıt devam ediyor olabilir...</p>
      </div>

      <table v-else class="terminal-table">
        <thead>
          <tr>
            <th v-for="header in terminalHeaders" :key="header">
              {{ header }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(message, index) in filteredLiveMessages"
            :key="index"
            class="terminal-row"
            :class="{ 'new-row': message.isNew }"
          >
            <td>{{ formatTimestamp(message.timestamp) }}</td>
            <td>{{ getValue(message, "speed") }}</td>
            <td>{{ getValue(message, "batteryVoltage") }}</td>
            <td>{{ getValue(message, "awaitkWh") }}</td>
            <!-- <td>{{ getValue(message, "spentedkWh") }}</td> -->
            <td>{{ getValue(message, "batteryTemperature") }}</td>
            <td>{{ getValue(message, "motorTemperature") }}</td>
            <td>{{ getValue(message, "bmsTemperature") }}</td>
            <!-- <td>{{ getValue(message, "segment") }}</td> -->
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
export default {
  name: "RecordingTerminal",
  props: {
    liveMessages: {
      type: Array,
      default: () => [],
    },
    isRecording: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      terminalSearch: "",
      terminalHeaders: [
        "Zaman",
        "Hız",
        "Batarya Voltaj",
        "Kalan kWh",
        // "Tüketilen kWh",
        "Batarya Sıc.",
        "Akım",
        "SoC",
        // "Segment",
      ],
      // Auto-refresh related data
      autoRefreshEnabled: true,
      refreshInterval: null,
      refreshRate: 500, // 500ms refresh rate (daha hızlı yenileme)
      lastUpdated: null,
      currentRecordingFilename: null,
      fileLastModified: null,
      isRefreshing: false,
      localMessages: [],
    };
  },
  computed: {
    // Filtrelenmiş canlı mesajlar
    filteredLiveMessages() {
      // Lokal mesajlar varsa onları kullan, yoksa prop'tan gelenleri
      let messages =
        this.localMessages.length > 0 ? this.localMessages : this.liveMessages;

      if (!messages || messages.length === 0) {
        return [];
      }

      if (!this.terminalSearch.trim()) {
        return messages;
      }

      const searchTerm = this.terminalSearch.trim().toLowerCase();
      return messages.filter((message) => {
        // JSON.stringify ile tüm nesneyi metin olarak alıp içinde ara
        return JSON.stringify(message).toLowerCase().includes(searchTerm);
      });
    },
  },
  watch: {
    // Prop'tan gelen mesajların değişimini izle
    liveMessages: {
      handler(newMessages, oldMessages) {
        if (newMessages.length > 0) {
          // Lokal mesajları güncelle
          this.localMessages = [...newMessages].map((msg) => ({
            ...msg,
            isNew: oldMessages && newMessages.length > oldMessages.length,
          }));

          this.$nextTick(() => {
            this.scrollToBottom();
          });

          // Yeni mesaj vurgulamalarını biraz sonra kaldır
          if (oldMessages && newMessages.length > oldMessages.length) {
            setTimeout(() => {
              this.localMessages = this.localMessages.map((msg) => ({
                ...msg,
                isNew: false,
              }));
            }, 1000);
          }
        }
      },
      deep: true,
      immediate: true,
    },

    // Terminal araması değiştiğinde tekrar scroll yap
    terminalSearch() {
      this.$nextTick(() => {
        this.scrollToBottom();
      });
    },

    // Kayıt durumu değişikliklerini izle
    isRecording(newVal, oldVal) {
      if (newVal) {
        // Kayıt başladı
        this.setupAutoRefresh();
        // Parent'dan mevcut dosya adını al
        this.getCurrentFilename();
      } else if (oldVal) {
        // Kayıt durdu
        this.clearAutoRefresh();
        this.currentRecordingFilename = null;
        this.fileLastModified = null;
      }
    },
  },
  mounted() {
    // İlk yüklemede scroll'u en alta indir
    this.$nextTick(() => {
      this.scrollToBottom();
    });

    // Kayıt aktifse otomatik yenilemeyi kur
    if (this.isRecording) {
      this.setupAutoRefresh();
      this.getCurrentFilename();
    }

    // Prop mesajlarını lokal mesajlara kopyala
    if (this.liveMessages && this.liveMessages.length > 0) {
      this.localMessages = [...this.liveMessages];
    }
  },
  beforeDestroy() {
    // Bileşen yok edildiğinde interval'i temizle
    this.clearAutoRefresh();
  },
  methods: {
    // Veri değerlerini güvenli şekilde al
    getValue(message, key) {
      if (!message || !message.value) return "N/A";
      return message.value[key] !== undefined ? message.value[key] : "N/A";
    },

    // Terminal görünümünü en alta kaydırma
    scrollToBottom() {
      const terminalView = this.$refs.terminalView;
      if (terminalView) {
        terminalView.scrollTop = terminalView.scrollHeight;
      }
    },

    // Uptime formatla (timestamp yerine)
    formatTimestamp(uptime) {
      if (!uptime) return "N/A";

      // uptime örneği: "123456ms" veya sayı
      if (typeof uptime === "string" && uptime.endsWith("ms")) {
        return uptime; // Zaten ms formatında, direkt döndür
      } else if (typeof uptime === "number") {
        return `${uptime}ms`; // Sayı ise ms ekle
      } else if (!isNaN(uptime)) {
        return `${uptime}ms`; // String sayı ise ms ekle
      }

      return uptime; // Diğer durumlarda olduğu gibi döndür
    },

    // Son güncelleme zamanını formatla
    formatLastUpdated(timestamp) {
      if (!timestamp) return "";
      const date = new Date(timestamp);
      return date.toLocaleTimeString("tr-TR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    },

    // Otomatik yenileme özelliğini aç/kapat
    toggleAutoRefresh() {
      this.autoRefreshEnabled = !this.autoRefreshEnabled;

      if (this.autoRefreshEnabled) {
        this.setupAutoRefresh();
      } else {
        this.clearAutoRefresh();
      }
    },

    // Otomatik yenileme aralığını kur
    setupAutoRefresh() {
      if (this.autoRefreshEnabled && !this.refreshInterval) {
        this.refreshInterval = setInterval(() => {
          this.fetchLatestData();
        }, this.refreshRate);
      }
    },

    // Yenileme aralığını temizle
    clearAutoRefresh() {
      if (this.refreshInterval) {
        clearInterval(this.refreshInterval);
        this.refreshInterval = null;
      }
    },

    // Parent'dan mevcut dosya adını al
    getCurrentFilename() {
      // Parent bileşenindeki socketData'dan dosya adını al
      if (this.$parent && this.$parent.socketData) {
        this.currentRecordingFilename = this.$parent.socketData.filename;
      }
    },

    // Sunucudan en son verileri getir
    async fetchLatestData() {
      // Sadece kayıt aktifse ve dosya adımız varsa çalıştır
      if (!this.isRecording || !this.currentRecordingFilename) {
        // Dosya adını yeniden almayı dene
        this.getCurrentFilename();
        if (!this.currentRecordingFilename) return;
      }

      // Eğer halihazırda yenileme yapılıyorsa, çıkış yap
      if (this.isRefreshing) return;

      this.isRefreshing = true;

      try {
        // Önbelleği önlemek için cacheBuster ekle
        const cacheBuster = new Date().getTime();
        const response = await fetch(
          `https://socket.revoltt3.com/api/recording/${this.currentRecordingFilename}?t=${cacheBuster}`
        );

        if (!response.ok) {
          console.error(`Error fetching latest data: ${response.status}`);
          this.isRefreshing = false;
          return;
        }

        const data = await response.json();

        // Dosya meta bilgileri varsa ve değişmediyse işlem yapma
        if (
          data.fileInfo &&
          this.fileLastModified &&
          this.fileLastModified === data.fileInfo.lastModified
        ) {
          this.isRefreshing = false;
          return;
        }

        // Dosya meta bilgileri varsa, son değiştirilme zamanını güncelle
        if (data.fileInfo) {
          this.fileLastModified = data.fileInfo.lastModified;
        }

        if (data.records && data.records.length > 0) {
          // Son 10 kaydı al - performans için
          const recentRecords = data.records.slice(-10);

          // Kayıtları liveMessages formatına dönüştür
          const newMessages = recentRecords.map((record) => ({
            timestamp: record.timestamp,
            type: "telemetry",
            value: {
              speed: record.speed,
              batteryVoltage: record.batteryVoltage,
              awaitkWh: record.awaitkWh,
              spentedkWh: record.spentedkWh,
              batteryTemperature: record.batteryTemperature,
              motorTemperature: record.motorTemperature,
              bmsTemperature: record.bmsTemperature,
              segment: record.segment,
            },
            isNew: true,
          }));

          // En son timestamp'i al
          let latestTimestamp = "1970-01-01T00:00:00.000Z";
          if (this.localMessages.length > 0) {
            latestTimestamp = this.localMessages.reduce((latest, msg) => {
              return msg.timestamp > latest ? msg.timestamp : latest;
            }, latestTimestamp);
          }

          // Sadece yeni mesajları filtrele
          const uniqueNewMessages = newMessages.filter(
            (msg) => msg.timestamp > latestTimestamp
          );

          if (uniqueNewMessages.length > 0) {
            // Lokal mesajları güncelle
            const updatedMessages = [
              ...this.localMessages,
              ...uniqueNewMessages,
            ];

            // Maksimum 100 mesaj sakla
            this.localMessages =
              updatedMessages.length > 100
                ? updatedMessages.slice(-100)
                : updatedMessages;

            // Yeni mesaj vurgulamalarını biraz sonra kaldır
            setTimeout(() => {
              this.localMessages = this.localMessages.map((msg) => ({
                ...msg,
                isNew: false,
              }));
            }, 1000);

            // Parent'a da bildir
            this.$emit("update-messages", uniqueNewMessages);
          }

          // Son güncelleme zamanını güncelle
          this.lastUpdated = new Date();
        }
      } catch (error) {
        console.error("Error fetching latest recording data:", error);
      } finally {
        this.isRefreshing = false;
      }
    },
  },
};
</script>

<style scoped>
.terminal-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid #ddd;
}

.panel-actions {
  display: flex;
  gap: 0.5rem;
}

.action-button {
  background: none;
  border: none;
  cursor: pointer;
  padding: 5px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-button:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.action-button.active-toggle {
  color: #2c3930;
  background-color: rgba(0, 0, 0, 0.05);
}

.terminal-filter {
  padding: 1rem;
  border-bottom: 1px solid #ddd;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-input {
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  width: 100%;
  max-width: 300px;
}

.refresh-status {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: #666;
}

.refresh-button {
  background: none;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
  border-radius: 4px;
}

.refresh-button:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.refresh-button.refreshing {
  pointer-events: none;
  opacity: 0.7;
}

.terminal-view {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem;
  background-color: #1e1e1e;
  color: #f0f0f0;
  font-family: "Consolas", "Courier New", monospace;
  font-size: 0.9rem;
}

.terminal-table {
  width: 100%;
  border-collapse: collapse;
}

.terminal-table th {
  padding: 0.5rem;
  text-align: left;
  border-bottom: 1px solid #444;
  background-color: #333;
  color: #fff;
  font-weight: normal;
  position: sticky;
  top: 0;
  z-index: 1;
}

.terminal-table td {
  padding: 0.5rem;
  text-align: left;
  border-bottom: 1px solid #333;
}

.terminal-row:hover {
  background-color: #2a2a2a;
}

.terminal-row.new-row {
  background-color: rgba(44, 57, 48, 0.25);
  animation: highlight 1s ease-out;
}

@keyframes highlight {
  from {
    background-color: rgba(44, 57, 48, 0.6);
  }
  to {
    background-color: rgba(44, 57, 48, 0.25);
  }
}

.no-data-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  color: #aaa;
  text-align: center;
  padding: 2rem;
}

.no-data-message .material-symbols-outlined {
  font-size: 2rem;
}
</style>
