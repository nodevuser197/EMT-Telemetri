<template>
  <div class="recording-details">
    <div class="panel-header">
      <h2>{{ recordingFilename }}</h2>
      <div class="panel-actions">
        <button @click="$emit('close')" class="action-button">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
    </div>

    <div v-if="recordingDetails.loading" class="loading">
      <span class="material-symbols-outlined spin">progress_activity</span>
      Veriler yükleniyor...
    </div>

    <div v-else-if="recordingDetails.error" class="error-message">
      <span class="material-symbols-outlined">error</span>
      {{ recordingDetails.error }}
    </div>

    <div v-else class="recording-data">
      <div class="table-controls">
        <input
          type="text"
          v-model="search"
          placeholder="Ara..."
          class="search-input"
        />
        <button @click="exportAsCSV" class="export-button">
          <span class="material-symbols-outlined">download</span>
          CSV İndir
        </button>
      </div>

      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th v-for="header in recordingDetails.headers" :key="header">
                {{ header }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(record, index) in filteredRecords" :key="index">
              <td
                v-for="header in recordingDetails.headers"
                :key="`${index}-${header}`"
              >
                {{ record[header] }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination">
        <span>Toplam: {{ recordingDetails.totalRecords }} kayıt</span>
        <div class="page-controls">
          <button
            @click="currentPage = 1"
            :disabled="currentPage === 1"
            class="page-button"
          >
            <span class="material-symbols-outlined">first_page</span>
          </button>
          <button
            @click="currentPage--"
            :disabled="currentPage === 1"
            class="page-button"
          >
            <span class="material-symbols-outlined">chevron_left</span>
          </button>
          <span>Sayfa {{ currentPage }} / {{ totalPages }}</span>
          <button
            @click="currentPage++"
            :disabled="currentPage === totalPages"
            class="page-button"
          >
            <span class="material-symbols-outlined">chevron_right</span>
          </button>
          <button
            @click="currentPage = totalPages"
            :disabled="currentPage === totalPages"
            class="page-button"
          >
            <span class="material-symbols-outlined">last_page</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "RecordingDetails",
  props: {
    recordingFilename: {
      type: String,
      required: true,
    },
    recordingDetails: {
      type: Object,
      required: true,
    },
  },
  data() {
    return {
      search: "",
      currentPage: 1,
      pageSize: 20,
    };
  },
  computed: {
    // Filtrelenmiş kayıtlar
    filteredRecords() {
      let records = this.recordingDetails.records || [];

      // Arama filtresini uygula
      if (this.search.trim()) {
        const searchTerm = this.search.trim().toLowerCase();
        records = records.filter((record) => {
          // Tüm alanlarda ara
          return Object.values(record).some((value) =>
            String(value).toLowerCase().includes(searchTerm)
          );
        });
      }

      // Sayfala
      const start = (this.currentPage - 1) * this.pageSize;
      const end = start + this.pageSize;
      return records.slice(start, end);
    },

    // Toplam sayfa sayısı
    totalPages() {
      if (!this.recordingDetails.records) return 1;

      let totalRecords = this.recordingDetails.records.length;

      // Arama varsa filtrelenmiş kayıt sayısını kullan
      if (this.search.trim()) {
        const searchTerm = this.search.trim().toLowerCase();
        totalRecords = this.recordingDetails.records.filter((record) => {
          return Object.values(record).some((value) =>
            String(value).toLowerCase().includes(searchTerm)
          );
        }).length;
      }

      return Math.max(1, Math.ceil(totalRecords / this.pageSize));
    },
  },
  watch: {
    // Arama değiştiğinde sayfa 1'e dön
    search() {
      this.currentPage = 1;
    },
    // Kayıt değiştiğinde sayfa 1'e dön
    recordingFilename() {
      this.currentPage = 1;
      this.search = "";
    },
  },
  methods: {
    // CSV dosyası olarak dışa aktar
    exportAsCSV() {
      if (
        !this.recordingFilename ||
        !this.recordingDetails.records ||
        this.recordingDetails.records.length === 0
      )
        return;

      // CSV başlıklarını oluştur
      let csv = this.recordingDetails.headers.join(",") + "\n";

      // Filtrelenmiş verileri ekle (eğer arama yapıldıysa sadece filtrelenmiş olanları)
      let records = this.recordingDetails.records;
      if (this.search.trim()) {
        const searchTerm = this.search.trim().toLowerCase();
        records = records.filter((record) => {
          return Object.values(record).some((value) =>
            String(value).toLowerCase().includes(searchTerm)
          );
        });
      }

      // Satırları ekle
      records.forEach((record) => {
        const row = this.recordingDetails.headers.map((header) => {
          const value = record[header];
          if (
            typeof value === "string" &&
            (value.includes(",") || value.includes('"'))
          ) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        });
        csv += row.join(",") + "\n";
      });

      // CSV dosyasını indir
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `filtered_${this.recordingFilename}`);
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
  },
};
</script>

<style scoped>
.recording-details {
  flex: 1;
  display: flex;
  flex-direction: column;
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

.recording-data {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 1rem;
  overflow: hidden;
}

.table-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.search-input {
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  flex: 1;
  max-width: 300px;
}

.export-button {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0.5rem 1rem;
  background-color: var(--main-aside-dark, #3d0435);
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.export-button:hover {
  opacity: 0.9;
}

.table-container {
  flex: 1;
  overflow: auto;
  margin-bottom: 1rem;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th,
.data-table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid #ddd;
  white-space: nowrap;
}

.data-table th {
  position: sticky;
  top: 0;
  background-color: #f8f8f8;
  z-index: 1;
  font-weight: 600;
}

/* Sayfalama kontrolları */
.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 1rem;
  border-top: 1px solid #ddd;
}

.page-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.page-button {
  background: none;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
  border-radius: 4px;
}

.page-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-button:not(:disabled):hover {
  background-color: rgba(0, 0, 0, 0.05);
}

/* Yükleniyor ve hata mesajları */
.loading,
.error-message {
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
