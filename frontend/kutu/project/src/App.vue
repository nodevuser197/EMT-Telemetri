<template>
  <div class="app-container">
    <h1>QR Kod Okuyucu ve CSV Arama</h1>

    <!-- CSV Dosya Bilgisi -->
    <div class="panel">
      <h2>CSV Veri Kaynağı</h2>
      <p v-if="isLoading" class="loading-message">CSV verisi yükleniyor...</p>
      <p v-else-if="csvData.length > 0" class="success-message">
        CSV verisi yüklendi! ({{ csvData.length }} satır)
      </p>
      <p v-else class="error-message">CSV verisi yüklenemedi.</p>

      <!-- Dosya yolunu değiştirme seçeneği (opsiyonel) -->
      <div class="csv-path-option">
        <label for="csvPath">CSV Dosya Yolu:</label>
        <input
          type="text"
          id="csvPath"
          v-model="csvFilePath"
          placeholder="/data/products.csv"
          class="text-input"
        />
        <button
          @click="loadCsvFromServer(csvFilePath)"
          class="btn btn-secondary"
        >
          Yeniden Yükle
        </button>
      </div>
    </div>

    <!-- Manuel Kod Giriş Alanı -->
    <div class="panel">
      <h2>Manuel Kod Girişi</h2>
      <div class="manual-input-container">
        <input
          type="text"
          v-model="manualCodeInput"
          placeholder="Örn: (01)ABM3B-8.000MHZ-B2-T(241)ABM3B-8.000MHZ-B2-T(30)10"
          class="text-input full-width"
        />
        <button @click="processManualInput" class="btn btn-primary">
          Kodu İşle
        </button>
      </div>
    </div>

    <!-- QR Kod Okuyucu Kontrolleri -->
    <div class="panel">
      <h2>QR Kod Tarayıcı</h2>
      <div v-if="!isScannerActive">
        <button @click="startScanner" class="btn btn-primary">
          QR Kod Taramayı Başlat
        </button>
      </div>

      <div v-else class="scanner-container">
        <StreamBarcodeReader
          @decode="onDecode"
          @loaded="onLoaded"
        ></StreamBarcodeReader>
        <button @click="stopScanner" class="btn btn-danger">
          Taramayı Durdur
        </button>
      </div>
    </div>

    <!-- Tarama Sonucu -->
    <div v-if="scanResult" class="panel result-panel">
      <h2>Tarama Sonucu</h2>
      <div class="result-container">
        <p><strong>QR Kod İçeriği:</strong> {{ scanResult }}</p>
        <p>
          <strong>Çıkarılan Kod:</strong>
          <span class="highlight">{{ extractedCode }}</span>
        </p>
      </div>
    </div>

    <!-- Arama Sonucu -->
    <div v-if="searchResult" class="panel result-panel">
      <h2>Arama Sonucu</h2>
      <div class="result-container">
        <p>
          <strong>Ürün Kodu:</strong>
          <span class="highlight">{{ extractedCode }}</span>
        </p>
        <p>
          <strong>Kategori:</strong>
          <span class="category-highlight">{{ searchResult }}</span>
        </p>
      </div>
    </div>

    <!-- Hata Mesajları -->
    <div v-if="error" class="panel error-panel">
      <h2>Hata</h2>
      <p>{{ error }}</p>
    </div>
  </div>
</template>

<script>
import { StreamBarcodeReader } from "vue-barcode-reader";
import Papa from "papaparse";

export default {
  name: "App",
  components: {
    StreamBarcodeReader,
  },
  data() {
    return {
      isScannerActive: false,
      scanResult: "",
      extractedCode: "",
      searchResult: "",
      csvData: [],
      error: "",
      isLoading: false,
      csvFilePath: "/data/products.csv", // CSV dosyasının yolu
      manualCodeInput: "", // Manuel kod girişi için
    };
  },

  created() {
    // Bileşen oluşturulduğunda CSV dosyasını sunucudan yükle
    this.loadCsvFromServer(this.csvFilePath);
  },
  methods: {
    // Manuel Kod İşleme
    processManualInput() {
      if (!this.manualCodeInput) {
        this.error = "Lütfen işlenecek bir kod girin";
        return;
      }

      this.scanResult = this.manualCodeInput;
      this.extractCode(this.manualCodeInput);
      this.searchInCsv();

      // Sonuçlara otomatik kaydırma
      this.$nextTick(() => {
        const resultElements = document.querySelectorAll(".result-panel");
        if (resultElements.length > 0) {
          resultElements[0].scrollIntoView({ behavior: "smooth" });
        }
      });
    },

    // QR Kod Tarama İşlemleri
    startScanner() {
      this.isScannerActive = true;
      this.error = "";
    },
    stopScanner() {
      this.isScannerActive = false;
    },
    onLoaded() {
      console.log("Kamera başarıyla başlatıldı");
    },
    onDecode(result) {
      this.scanResult = result;
      this.extractCode(result);
      this.searchInCsv();

      // Sonuçlara otomatik kaydırma
      this.$nextTick(() => {
        const resultElements = document.querySelectorAll(".result-panel");
        if (resultElements.length > 0) {
          resultElements[0].scrollIntoView({ behavior: "smooth" });
        }
      });
    },

    // CSV Dosya İşlemleri
    handleCsvUpload(event) {
      const file = event.target.files[0];
      if (!file) return;

      this.isLoading = true;
      this.error = "";

      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          this.csvData = results.data;
          this.isLoading = false;
          console.log("CSV yüklendi:", this.csvData.length, "satır");
        },
        error: (error) => {
          this.error = `CSV okuma hatası: ${error.message}`;
          this.isLoading = false;
        },
      });
    },

    loadCsvFromServer(filename = "/data/products.csv") {
      this.isLoading = true;
      this.error = "";

      fetch(filename)
        .then((response) => {
          if (!response.ok) {
            throw new Error(`HTTP hata! durum: ${response.status}`);
          }
          return response.text();
        })
        .then((csvText) => {
          Papa.parse(csvText, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
              this.csvData = results.data;
              this.isLoading = false;
              console.log(
                "Sunucudan CSV yüklendi:",
                this.csvData.length,
                "satır"
              );
            },
            error: (error) => {
              this.error = `CSV işleme hatası: ${error.message}`;
              this.isLoading = false;
            },
          });
        })
        .catch((error) => {
          this.error = `CSV dosyası yükleme hatası: ${error.message}`;
          this.isLoading = false;
        });
    },

    // Kod Çıkarma ve Arama İşlemleri
    extractCode(qrText) {
      // (01)ABM3B-8.000MHZ-B2-T(241)ABM3B-8.000MHZ-B2-T(30)10 formatındaki QR kodlardan çıkarma
      // veya (01)(241)0805S8F249JT5E(30)100(7007)MSL 1 formatındaki QR kodlardan çıkarma

      try {
        let code = "";

        // İlk formatta (01)XXXX(241)XXXX(30)XX, (01) ile başlayan kodu alır
        if (qrText.includes("(01)") && qrText.includes("(241)")) {
          const startIndex01 = qrText.indexOf("(01)") + 4;
          const endIndex01 = qrText.indexOf("(241)");
          if (endIndex01 > startIndex01) {
            code = qrText.substring(startIndex01, endIndex01).trim();
          }

          // Eğer boş gelirse (241) ile devam eden kodu dene
          if (!code) {
            const startIndex241 = qrText.indexOf("(241)") + 5;
            const endIndex241 = qrText.indexOf("(30)", startIndex241);
            if (endIndex241 > startIndex241) {
              code = qrText.substring(startIndex241, endIndex241).trim();
            }
          }
        }
        // İkinci formatta sadece (241)XXXX(30) formatını kontrol et
        else if (qrText.includes("(241)") && qrText.includes("(30)")) {
          const startIndex = qrText.indexOf("(241)") + 5;
          const endIndex = qrText.indexOf("(30)", startIndex);
          if (endIndex > startIndex) {
            code = qrText.substring(startIndex, endIndex).trim();
          }
        }

        this.extractedCode = code;
        return code;
      } catch (err) {
        this.error = `Kod çıkarma hatası: ${err.message}`;
        return "";
      }
    },

    searchInCsv() {
      if (!this.extractedCode || this.csvData.length === 0) {
        this.searchResult = "";
        if (!this.extractedCode) {
          this.error = "Aranacak kod bulunamadı";
        } else if (this.csvData.length === 0) {
          this.error = "CSV verisi yüklenmedi";
        }
        return;
      }

      this.error = "";

      try {
        // CSV'nin ilk satırından sütun isimlerini al
        const headers = Object.keys(this.csvData[0]);
        if (headers.length < 2) {
          this.error =
            "CSV dosyası en az 2 sütun içermelidir (Kod ve Kategori)";
          return;
        }

        // Kodu ilk sütunda ara
        const foundItem = this.csvData.find((row) => {
          // Kodun tam eşleşmesini ara (büyük/küçük harf duyarsız)
          return (
            row[headers[0]].toLowerCase() === this.extractedCode.toLowerCase()
          );
        });

        if (foundItem) {
          // İkinci sütundaki kategori bilgisini al
          this.searchResult = foundItem[headers[1]];
        } else {
          this.searchResult = "";
          this.error = `"${this.extractedCode}" kodu CSV dosyasında bulunamadı`;
        }
      } catch (err) {
        this.error = `CSV'de arama hatası: ${err.message}`;
        this.searchResult = "";
      }
    },
  },
};
</script>

<style>
.app-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  font-family: "Arial", sans-serif;
}

h1 {
  text-align: center;
  color: #2c3e50;
  margin-bottom: 30px;
}

h2 {
  color: #3498db;
  margin-top: 0;
}

.panel {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.scanner-container {
  width: 100%;
}

.btn {
  padding: 10px 15px;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  margin-right: 10px;
  margin-bottom: 10px;
}

.btn-primary {
  background-color: #3498db;
  color: white;
}

.btn-danger {
  background-color: #e74c3c;
  color: white;
}

.btn-secondary {
  background-color: #7f8c8d;
  color: white;
}

.text-input {
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  margin-right: 10px;
  width: 250px;
}

.full-width {
  width: 100%;
  margin-bottom: 10px;
  box-sizing: border-box;
}

.loading-message {
  color: #3498db;
  font-style: italic;
}

.error-message {
  color: #e74c3c;
}

.csv-path-option {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #eee;
}

.result-panel {
  border-left: 4px solid #3498db;
}

.result-container {
  background-color: white;
  padding: 15px;
  border-radius: 4px;
}

.highlight {
  background-color: #ffe6b3;
  padding: 2px 5px;
  border-radius: 3px;
  font-weight: bold;
}

.category-highlight {
  background-color: #d5f5e3;
  padding: 2px 5px;
  border-radius: 3px;
  font-weight: bold;
  color: #27ae60;
}

.success-message {
  color: #27ae60;
  font-weight: bold;
}

.error-panel {
  background-color: #fff0f0;
  border-left: 4px solid #e74c3c;
}

.error-panel h2 {
  color: #e74c3c;
}

.manual-input-container {
  display: flex;
  flex-direction: column;
}
</style>
