<template>
  <div class="left-panel">
    <div class="list-header">
      <h2>Mevcut Kayıtlar</h2>
      <button @click="$emit('refresh')" class="refresh-button">
        <span class="material-symbols-outlined">refresh</span>
      </button>
    </div>

    <div v-if="loading" class="loading">
      <span class="material-symbols-outlined spin">progress_activity</span>
      Yükleniyor...
    </div>

    <div v-else-if="error" class="error-message">
      <span class="material-symbols-outlined">error</span>
      {{ error }}
    </div>

    <div v-else-if="recordings.length === 0" class="no-recordings">
      <span class="material-symbols-outlined">folder_off</span>
      Henüz kayıt bulunmuyor.
    </div>

    <div class="table-wrapper" v-else>
      <table class="recordings-table">
        <thead>
          <tr>
            <th>Dosya Adı</th>
            <th>Oluşturulma Tarihi</th>
            <th>Boyut</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="recording in recordings"
            :key="recording.filename"
            :class="{
              'selected-row': selectedRecording === recording.filename,
            }"
          >
            <td>{{ recording.filename }}</td>
            <td>{{ formatDate(recording.created) }}</td>
            <td>{{ formatSize(recording.size) }}</td>
            <td>
              <button
                @click="$emit('view-recording', recording.filename)"
                class="view-button"
              >
                <span class="material-symbols-outlined">visibility</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
export default {
  name: "RecordingsList",
  props: {
    recordings: {
      type: Array,
      default: () => [],
    },
    loading: {
      type: Boolean,
      default: false,
    },
    error: {
      type: String,
      default: null,
    },
    selectedRecording: {
      type: String,
      default: null,
    },
  },
  methods: {
    // Tarihi formatla
    formatDate(dateString) {
      const date = new Date(dateString);
      return date.toLocaleDateString("tr-TR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    },

    // Dosya boyutunu formatla
    formatSize(bytes) {
      if (bytes < 1024) return bytes + " B";
      else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
      else return (bytes / 1048576).toFixed(1) + " MB";
    },
  },
};
</script>

<style scoped>
.left-panel {
  flex: 1;
  min-width: 40%;
  max-width: 50%;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid #ddd;
  position: sticky;
  top: 0;
  z-index: 5;
  background-color: #fff;
}

.refresh-button {
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  color: var(--main-button);
}

.refresh-button:hover {
  background-color: rgba(0, 0, 0, 0.1);
}

/* Yeni tablo sarmalayıcısı - scrolling için */
.table-wrapper {
  overflow-y: auto;
  flex: 1;
  height: 100%;
}

.recordings-table {
  width: 100%;
  border-collapse: collapse;
}

.recordings-table th,
.recordings-table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid #ddd;
}

.recordings-table th {
  background-color: rgba(0, 0, 0, 0.05);
  font-weight: 600;
  position: sticky;
  top: 0;
  z-index: 1;
}

.view-button {
  background: none;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
  border-radius: 4px;
  color: var(--main-button);
}

.view-button:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.selected-row {
  background-color: rgba(0, 0, 0, 0.05);
}

/* Yükleniyor ve hata mesajları */
.loading,
.error-message,
.no-recordings {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  color: #666;
  gap: 10px;
  flex: 1;
}

.error-message {
  color: #e53935;
}

.spin {
  animation: spin 1.5s infinite linear;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
