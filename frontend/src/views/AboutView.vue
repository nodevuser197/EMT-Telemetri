<template>
  <div class="recordings-page">
    <h1>Telemetri Kayıtları</h1>

    <!-- Kayıt Durumu -->
    <recording-status
      :is-connected="isConnected"
      :is-recording="isRecording"
      :current-filename="currentFilename"
    />

    <!-- Ana İçerik - İki Sütunlu Düzen -->
    <div class="split-container">
      <!-- SOL TARAF: Kayıt Listesi -->
      <recordings-list
        :recordings="recordings"
        :loading="loading"
        :error="error"
        :selected-recording="selectedRecording"
        @refresh="loadRecordings"
        @view-recording="viewRecording"
      />

      <!-- SAĞ TARAF: Canlı Kayıt Terminali veya Kayıt Detayları -->
      <div class="right-panel">
        <!-- Terminal Görünümü veya Kayıt Detayları -->
        <recording-terminal
          v-if="isRecording || (!selectedRecording && liveMessages.length > 0)"
          :live-messages="liveMessages"
          :is-recording="isRecording"
          @clear="clearLiveMessages"
          @update-messages="updateLiveMessages"
          ref="terminalComponent"
        />

        <recording-details
          v-else-if="selectedRecording"
          :recording-filename="selectedRecording"
          :recording-details="recordingDetails"
          @close="closeSelectedRecording"
        />

        <!-- Hiçbir şey seçili değilse boş görünüm -->
        <div v-else class="empty-terminal">
          <div class="empty-message">
            <span class="material-symbols-outlined">info</span>
            <p>
              Kayıt yapıldığında veya bir kayıt seçildiğinde veriler burada
              görüntülenecektir.
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import RecordingStatus from "@/components/RecordingStatus.vue";
import RecordingsList from "@/components/RecordingsList.vue";
import RecordingTerminal from "@/components/RecordingTerminal.vue";
import RecordingDetails from "@/components/RecordingDetails.vue";

export default {
  name: "RecordingsPage",
  components: {
    RecordingStatus,
    RecordingsList,
    RecordingTerminal,
    RecordingDetails,
  },
  inject: ["socketData"], // Websocket verilerini inject ediyoruz
  data() {
    return {
      // WebSocket durumu
      isConnected: false,
      isRecording: false,
      currentFilename: null,

      // Kayıt listesi
      recordings: [],
      loading: false,
      error: null,

      // Canlı Terminal verileri
      liveMessages: [],
      maxTerminalMessages: 200, // Terminal ekranında en fazla gösterilecek mesaj sayısı

      // Seçili kayıt
      selectedRecording: null,
      recordingDetails: {
        headers: [],
        records: [],
        totalRecords: 0,
        loading: false,
        error: null,
      },
    };
  },
  watch: {
    // Websocket bağlantı durumunu izle
    "socketData.isConnected"(newVal) {
      this.isConnected = newVal;
    },

    // Kayıt durumunu izle
    "socketData.isRecording"(newVal, oldVal) {
      this.isRecording = newVal;
      this.currentFilename = this.socketData.filename;

      // Kayıt tamamlandığında kayıt listesini yenile
      if (oldVal === true && newVal === false) {
        setTimeout(() => this.loadRecordings(), 1000);
      }
    },

    // WebSocket mesajlarını izle - canlı terminale ekle
    "socketData.messages": {
      handler(newMessages, oldMessages) {
        console.log(
          "AboutView watcher tetiklendi - yeni:",
          newMessages?.length,
          "eski:",
          oldMessages?.length
        );

        if (newMessages && newMessages.length > 0) {
          // Eğer oldMessages yoksa (ilk çalışma) veya yeni mesaj eklendiyse
          const oldLength = oldMessages ? oldMessages.length : 0;
          const newLength = newMessages.length;

          if (newLength > oldLength) {
            // Yeni eklenen mesajları işle
            const newAddedMessages = newMessages.slice(oldLength);

            newAddedMessages.forEach((message) => {
              console.log("Yeni mesaj tipi:", message.type);
              if (message.type === "test" || message.type === "telemetry") {
                console.log("Terminal'e ekleniyor:", message.type);
                this.addMessageToTerminal(message);
              }
            });
          }
        }
      },
      deep: true,
      immediate: false, // immediate: false yaparak ilk yüklemede çalışmasını engelleyelim
    },
  },
  mounted() {
    // Websocket durumunu al
    this.isConnected = this.socketData.isConnected || false;
    this.isRecording = this.socketData.isRecording || false;
    this.currentFilename = this.socketData.filename;

    // Mevcut mesajları işle (sayfa ilk yüklendiğinde)
    if (this.socketData.messages && this.socketData.messages.length > 0) {
      this.processExistingMessages(this.socketData.messages);
    }

    // Kayıtları yükle
    this.loadRecordings();

    console.log("AboutView socketData:", this.socketData);
    console.log("AboutView socketData.messages:", this.socketData.messages);

    // DEBUG: 2 saniyede bir socketData'yı logla
    setInterval(() => {
      // console.log(
      //   "socketData messages length:",
      //   this.socketData.messages?.length
      // );
      if (this.socketData.messages?.length > 0) {
        const lastMsg =
          this.socketData.messages[this.socketData.messages.length - 1];
        // console.log("Son mesaj tipi:", lastMsg.type);
        // console.log("Son mesaj tam:", JSON.stringify(lastMsg, null, 2)); // FULL MESAJI GÖR
      }
    }, 2000);
    let lastMessageCount = 0;

    const pollForTelemetry = () => {
      if (
        this.socketData.messages &&
        this.socketData.messages.length > lastMessageCount
      ) {
        console.log(
          `Yeni mesajlar tespit edildi: ${lastMessageCount} -> ${this.socketData.messages.length}`
        );

        // Yeni eklenen mesajları al
        const newMessages = this.socketData.messages.slice(lastMessageCount);

        newMessages.forEach((message) => {
          if (message.type === "telemetry" || message.type === "test") {
            console.log("Manuel polling - terminal'e ekleniyor:", message.type);
            this.addMessageToTerminal(message);
          }
        });

        lastMessageCount = this.socketData.messages.length;
      }
    };

    // Her 500ms kontrol et
    setInterval(pollForTelemetry, 500);

    // İlk çalışmada mevcut mesajları işle
    setTimeout(pollForTelemetry, 1000);
  },
  methods: {
    // Mevcut mesajları terminal görünümüne ekle
    processExistingMessages(messages) {
      const testOrTelemetryMessages = messages.filter(
        (msg) => msg.type === "test" || msg.type === "telemetry"
      );

      // Son 50 mesajı al
      const recentMessages = testOrTelemetryMessages.slice(-50);

      // Terminale ekle
      this.liveMessages = recentMessages;
    },

    // Terminal görünümüne mesaj ekle
    addMessageToTerminal(message) {
      const messageUptime = message.uptime || message.timestamp;

      const isDuplicate = this.liveMessages.some((existingMsg) => {
        const existingUptime = existingMsg.uptime || existingMsg.timestamp;
        return existingUptime === messageUptime;
      });

      if (isDuplicate) {
        console.log("Duplikasyon engellendi:", messageUptime);
        return; // Duplikaysa ekleme
      }

      this.liveMessages.push(message);

      setTimeout(() => {
        const rows = document.querySelectorAll(".terminal-row");
        const lastRow = rows[rows.length - 1];
        if (lastRow) {
          lastRow.style.backgroundColor = "#4CAF50";
          lastRow.style.transition = "background-color 2s ease-out";

          setTimeout(() => {
            lastRow.style.backgroundColor = "";
          }, 2000);
        }
      }, 50);

      // Maksimum mesaj sayısını kontrol et
      if (this.liveMessages.length > this.maxTerminalMessages) {
        this.liveMessages = this.liveMessages.slice(-this.maxTerminalMessages);
      }
    },

    // Update messages from the auto-refresh feature
    updateLiveMessages(newMessages) {
      if (!newMessages || newMessages.length === 0) return;

      // Get the latest uptime/timestamp from our current messages
      let latestValue = 0; // uptime için 0 başlangıcı
      if (this.liveMessages.length > 0) {
        latestValue = this.liveMessages.reduce((latest, msg) => {
          // Önce uptime'a bak, yoksa timestamp'e bak
          const msgValue =
            msg.uptime !== undefined
              ? msg.uptime
              : msg.timestamp
              ? new Date(msg.timestamp).getTime()
              : 0;
          return msgValue > latest ? msgValue : latest;
        }, latestValue);
      }

      // Only add messages that are newer than our latest message
      const newUniqueMsgs = newMessages.filter((msg) => {
        const timeValue = msg.uptime || new Date(msg.timestamp || 0).getTime();
        return timeValue > latestValue; // ✅ latestValue olmalı
      });

      if (newUniqueMsgs.length > 0) {
        this.liveMessages = [...this.liveMessages, ...newUniqueMsgs];

        if (this.liveMessages.length > this.maxTerminalMessages) {
          this.liveMessages = this.liveMessages.slice(
            -this.maxTerminalMessages
          );
        }
      }
    },

    // Terminal mesajlarını temizle
    clearLiveMessages() {
      this.liveMessages = [];
    },

    // Seçili kaydı kapat
    closeSelectedRecording() {
      this.selectedRecording = null;
      this.recordingDetails = {
        headers: [],
        records: [],
        totalRecords: 0,
        loading: false,
        error: null,
      };
    },

    // Kayıtları sunucudan getir
    async loadRecordings() {
      this.loading = true;
      this.error = null;

      try {
        const response = await fetch(
          "https://socket.revoltt3.com/api/recordings"
        );

        if (!response.ok) {
          throw new Error(`Sunucu hatası: ${response.status}`);
        }

        const data = await response.json();
        this.recordings = data.recordings || [];
      } catch (error) {
        console.error("Kayıtları yükleme hatası:", error);
        this.error =
          "Kayıtlar yüklenirken bir hata oluştu. Lütfen tekrar deneyin.";
      } finally {
        this.loading = false;
      }
    },

    // Belirli bir kaydı görüntüle
    async viewRecording(filename) {
      this.selectedRecording = filename;
      this.recordingDetails.loading = true;
      this.recordingDetails.error = null;

      try {
        const response = await fetch(
          `https://socket.revoltt3.com/api/recording/${filename}`
        );

        if (!response.ok) {
          throw new Error(`Sunucu hatası: ${response.status}`);
        }

        const data = await response.json();
        this.recordingDetails.headers = data.headers || [];
        this.recordingDetails.records = data.records || [];
        this.recordingDetails.totalRecords = data.totalRecords || 0;
      } catch (error) {
        console.error("Kayıt detaylarını yükleme hatası:", error);
        this.recordingDetails.error =
          "Kayıt detayları yüklenirken bir hata oluştu.";
      } finally {
        this.recordingDetails.loading = false;
      }
    },
  },
};
</script>

<style scoped>
.recordings-page {
  padding: 1.5rem;
  max-width: 100%;
  margin: 0 auto;
  height: calc(100vh - 120px);
  display: flex;
  flex-direction: column;
}

h1 {
  margin-bottom: 1.5rem;
  color: var(--main-color);
}

/* Split Container */
.split-container {
  display: flex;
  flex: 1;
  gap: 1.5rem;
  height: 100%;
  overflow: hidden;
}

/* Sağ Panel - Terminal veya Detay Görünümü */
.right-panel {
  flex: 1;
  min-width: 50%;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

/* Boş görünüm */
.empty-terminal {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2rem;
  background-color: #f9f9f9;
}

.empty-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  color: #666;
  text-align: center;
  max-width: 400px;
}

.empty-message .material-symbols-outlined {
  font-size: 3rem;
  color: #aaa;
}
</style>
