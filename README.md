# EMT Telemetri

Elektrikli aracın (Tetra · EMT) telemetri sistemi. Araç üzerindeki gömülü
firmware'den veriyi LTE üzerinden toplar, sunucu tarafında çözer ve canlı bir
panelde gösterir. **2024-2025 sezonunda yarış aracında kullanıldı.**

Sistem üç parçadan oluşur:

```
emt-telemetri/
├── EG915/      Araç tarafı gömülü firmware  (STM32 · C / HAL)
├── backbone/   Sunucu / veri omurgası        (Node.js)
└── frontend/   Yer istasyonu paneli          (Vue 3)
```

Veri akışı:

```
Araç (STM32 + EG915 LTE)  ──TCP──▶  backbone  ──WebSocket──▶  frontend
   10 baytlık paket           çözümleme / kayıt        canlı gösterge
```

---

## EG915 — Gömülü Firmware

Araç üzerinde çalışan, Quectel **EG915** LTE modülünü AT komutlarıyla süren
STM32 HAL tabanlı C firmware'i. Modem başlatma (CFUN, CREG, CGATT, CGDCONT,
CGACT), uyku yönetimi (QSCLK) ve TCP soketi (QIOPEN / QISEND / QICLOSE) akışını
durum makinesiyle yönetir.

Telemetri paketi 10 baytlık paketlenmiş bir yapıdır (hız, batarya gerilimi,
beklenen/harcanan kWh, batarya/motor/BYS sıcaklıkları, segment). Aracın CAN
hattından okunan değerler bu pakete doldurulup sunucuya gönderilir.

```
EG915/
├── inc/   Başlık dosyaları (komut tabloları, veri nesneleri, ayrıştırıcılar)
└── src/   Uygulama (genel handler, AT yanıt ayrıştırıcı, hata yönetimi)
```

> Derleme: STM32CubeIDE / Makefile projesine `inc/` ve `src/` olarak dahil
> edilir; HAL ve `main.h` include yolları proje tarafından sağlanır.

## backbone — Sunucu / Veri Omurgası

Araçtan gelen ham TCP paketlerini karşılayan, 10 baytlık yapıyı çözen ve
frontend'e WebSocket üzerinden ileten Node.js servisi. Ayrıca gelen veriyi
kayıt/teste yönelik biriktirir.

```bash
cd backbone
npm install
node main.js          # ya da: ./start-services.sh  (pm2 ekosistemi)
```

## frontend — Yer İstasyonu Paneli

Telemetriyi canlı gösteren Vue 3 paneli. Hız/gerilim göstergeleri (ApexCharts)
ve araç konumu (Leaflet) için arayüz sağlar; veriyi backbone'dan WebSocket ile
alır. Sunucu çalışmadığında simüle veriyle de denenebilir (demo modu).

```bash
cd frontend
npm install
npm run serve         # geliştirme
npm run build         # üretim derlemesi (dist/)
```

---

## Sezon

**2024-2025** sezonunda yarış aracında saha kullanımı.

## Lisans

MIT — Melih Özübek
