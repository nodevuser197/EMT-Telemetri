<template>
  <div class="telem-container">
    <!-- Üst satır: 1-1-2 oranında -->
    <div class="car-panel panel">
      <div class="car-image"><span class="car-badge">TETRA · EMT</span></div>
      <div class="car-gear">
        <div class="progressbar-wrapper">
          <ul class="progressbar">
            <li :class="currentGear === 0 ? 'Drive-active' : 'Drive'">Sürüş</li>
            <li :class="currentGear === 1 ? 'Reverse-active' : 'Reverse'">
              Geri
            </li>
            <li :class="currentGear === 2 ? 'Park-active' : 'Park'">Park</li>
            <li :class="currentGear === 3 ? 'Charge-active' : 'Charge'">
              Charge
            </li>
          </ul>
        </div>
      </div>
    </div>

    <div class="speed-panel panel">
      <Speedometer :speedValue="currentSpeed"></Speedometer>
    </div>

    <div class="map-panel panel">
      <RaceMap :segment="currentSegment"></RaceMap>
    </div>

    <!-- Orta satır: Durum panelleri ve sürücü bilgisi -->
    <div class="battery-panel panel">
      <h4>Batarya</h4>
      <p class="state-value">{{ batteryVoltage }}V</p>
    </div>

    <div class="energy-left-panel panel">
      <h4>Kalan Enerji</h4>
      <p class="state-value">{{ remainingEnergy }}W</p>
    </div>

    <div class="energy-used-panel panel">
      <h4>Harcanan Enerji</h4>
      <p class="state-value">{{ spentEnergy }}W</p>
    </div>

    <div class="battery-temp-panel panel">
      <h4>Batarya Sıcaklığı</h4>
      <p class="state-value">{{ batteryTemp }}°C</p>
    </div>

    <div class="motor-temp-panel panel">
      <h4>Çekilen Akım</h4>
      <p class="state-value">{{ motorTemp }}A</p>
    </div>

    <div class="bms-temp-panel panel">
      <h4>Batarya SoC</h4>
      <p class="state-value">{{ bmsTemp }}%</p>
    </div>

    <div class="driver-panel panel">
      <span>Sürücü Bilgileri</span>
    </div>

    <!-- Alt satır: Grafikler -->
    <div class="speed-graph-panel panel">
      <h4>Anlık Hız Grafiği</h4>
      <MiniBarGraph
        class="graph"
        type="Area"
        width="100%"
        height="180vh"
        dataName="Hız"
        :dataSeries="exampleSpeedSeries"
      ></MiniBarGraph>
    </div>

    <div class="data-graph-panel panel">
      <h4>Anlık Veri Trafiği</h4>
      <MiniBarGraph
        class="graph"
        type="Area"
        width="100%"
        height="180vh"
        dataName="Veri"
        :dataSeries="exampleDataRateSeries"
        defcurve="stepline"
      ></MiniBarGraph>
    </div>
  </div>
</template>

<script>
import Speedometer from "@/components/Speedometer.vue";
import RaceMap from "@/components/RaceMap.vue";
import MiniBarGraph from "@/components/MiniBarGraph.vue";
export default {
  name: "MainTelemView",
  inject: ["socketData", "sendSocketMessage"],
  mounted() {
    console.log("WebSocket bağlantı durumu:", this.socketData.isConnected);
    this.sendSocketMessage({ type: "hello", content: "world" });

    // Initialize with any existing data if available
    this.initializeWithExistingData();
  },
  watch: {
    "socketData.messages": {
      handler(newMessages) {
        if (newMessages.length === 0) return;

        // En son mesajı al
        const latestMessage = newMessages[newMessages.length - 1];

        // Eğer test veya telemetri mesajı ise işle
        if (
          latestMessage &&
          (latestMessage.type === "test" || latestMessage.type === "telemetry")
        ) {
          this.processLatestMessage(latestMessage);
        }
      },
      deep: true,
      immediate: true, // Component oluşturulduğunda hemen çalıştır
    },
  },
  components: {
    Speedometer,
    RaceMap,
    MiniBarGraph,
  },
  data() {
    return {
      // Temel değişkenler
      batteryVoltage: 0,
      remainingEnergy: 0,
      spentEnergy: 0,
      batteryTemp: 0,
      motorTemp: 0,
      bmsTemp: 0,
      currentSpeed: [0],
      currentGear: 0,
      currentSegment: 0,

      // Chart config
      speedChartMaxItems: 12,
      dataRateChartMaxItems: 9,
      lastProcessedMessageIndex: -1,

      // Sadece aktif olarak kullanılan grafik dizileri
      exampleSpeedSeries: [
        {
          name: "Anlık Hız",
          data: [0],
        },
      ],
      exampleDataRateSeries: [
        {
          name: "Anlık Data Hızı",
          data: [0],
        },
      ],
    };
  },
  methods: {
    // Initialize with existing data if any is available
    initializeWithExistingData() {
      const messages = this.socketData.messages;
      if (messages && messages.length > 0) {
        // Process only the latest message to set initial state
        this.processLatestMessage(messages[messages.length - 1]);

        // For charts, we can use a subset of recent messages to populate initial chart data
        // Get a subset of recent telemetry/test messages for charts
        const recentMessages = messages
          .filter(
            (msg) => msg && (msg.type === "test" || msg.type === "telemetry")
          )
          .slice(
            -Math.max(this.speedChartMaxItems, this.dataRateChartMaxItems)
          );

        // Reset chart data arrays
        this.exampleSpeedSeries[0].data = [];
        this.exampleDataRateSeries[0].data = [];

        // Populate chart data from recent messages
        recentMessages.reverse().forEach((msg) => {
          if (msg && msg.value) {
            if (msg.value.speed !== undefined) {
              this.exampleSpeedSeries[0].data.push(msg.value.speed);
              // Limit to max size
              if (
                this.exampleSpeedSeries[0].data.length > this.speedChartMaxItems
              ) {
                this.exampleSpeedSeries[0].data =
                  this.exampleSpeedSeries[0].data.slice(
                    -this.speedChartMaxItems
                  );
              }
            }

            // Calculate data size for data rate chart
            const dataSize = JSON.stringify(msg.value).length;
            this.exampleDataRateSeries[0].data.push(dataSize);
            // Limit to max size
            if (
              this.exampleDataRateSeries[0].data.length >
              this.dataRateChartMaxItems
            ) {
              this.exampleDataRateSeries[0].data =
                this.exampleDataRateSeries[0].data.slice(
                  -this.dataRateChartMaxItems
                );
            }
          }
        });
      }
    },

    // Process a single telemetry message
    processLatestMessage(message) {
      // Mesaj ve value kontrolü
      if (!message || !message.value) {
        console.warn("Received invalid message format:", message);
        return;
      }

      // Only process telemetry or test messages
      if (message.type !== "telemetry" && message.type !== "test") return;

      const latestData = message.value;
      console.log("Yeni mesaj alındı:", latestData);

      // Güvenli değişken güncellemeleri
      this.batteryVoltage = latestData.batteryVoltage || this.batteryVoltage;
      this.remainingEnergy = latestData.awaitkWh || this.remainingEnergy;
      this.spentEnergy = latestData.spentedkWh || this.spentEnergy;
      this.batteryTemp = latestData.batteryTemperature || this.batteryTemp;
      this.motorTemp = latestData.motorTemperature || this.motorTemp;
      this.bmsTemp = latestData.bmsTemperature || this.bmsTemp;

      // Vites güncellemesi (0 Sürüş · 1 Geri · 2 Park · 3 Şarj)
      if (latestData.gear !== undefined) {
        this.currentGear = latestData.gear;
      }

      // Hız güvenli güncellemesi
      if (latestData.speed !== undefined) {
        this.currentSpeed[0] = latestData.speed;
        // Hız grafiği güncelleme
        this.updateList(
          this.exampleSpeedSeries[0].data,
          latestData.speed,
          this.speedChartMaxItems
        );
      }

      // Segment güvenli güncellemesi
      if (latestData.segment !== undefined) {
        this.currentSegment = parseInt(latestData.segment, 10) || 0;
      }

      // Veri hızı grafiği güncelleme
      const dataSize = JSON.stringify(latestData).length;
      this.updateList(
        this.exampleDataRateSeries[0].data,
        dataSize,
        this.dataRateChartMaxItems
      );
    },

    updateList(array, newValue, maxSize) {
      array.unshift(newValue);
      if (array.length > maxSize) {
        array.pop();
      }
    },
  },
};
</script>

<style lang="scss" scoped>
/* Ana grid kapsayıcısı */
.telem-container {
  display: grid;
  width: calc(98vw - 3vw);
  height: 98vh;
  gap: 0.5vh; /* 12px yerine 0.5vh */
  padding: 0.5vh; /* 8px yerine 0.5vh */
  box-sizing: border-box;
  margin: 0;
  overflow: hidden;

  grid-template-columns: 1fr 1fr 1fr 1fr;
  grid-template-rows: 40vh 10vh 10vh 30vh;
  grid-template-areas:
    "car speed map map"
    "bat energy spent temp1"
    "temp2 temp3 driver driver"
    "graph1 graph1 graph2 graph2";
}

/* Panellerin grid alanları */
.car-panel {
  grid-area: car;
}
.speed-panel {
  grid-area: speed;
}
.map-panel {
  grid-area: map;
}
.battery-panel {
  grid-area: bat;
}
.energy-left-panel {
  grid-area: energy;
}
.energy-used-panel {
  grid-area: spent;
}
.battery-temp-panel {
  grid-area: temp1;
}
.motor-temp-panel {
  grid-area: temp2;
}
.bms-temp-panel {
  grid-area: temp3;
}
.driver-panel {
  grid-area: driver;
}
.speed-graph-panel {
  grid-area: graph1;
}
.data-graph-panel {
  grid-area: graph2;
}

/* Panel genel stili */
.panel {
  border: 0.3vh solid #8d6749; /* 4px yerine 0.3vh */
  border-radius: 1vh; /* 10px yerine 1vh */
  padding: 0.3vh; /* 5px yerine 0.3vh */
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  box-sizing: border-box;
}

/* Araba paneli */
.car-panel {
  .car-image {
    position: relative;
    width: 90%;
    height: 70%;
    display: flex;
    justify-content: center;
    align-items: center;
    overflow: hidden;
    border-radius: 0.8vh;

    &::before {
      content: "";
      position: absolute;
      inset: 0;
      background-image: url("../assets/not-load2.jpg");
      background-size: cover;
      background-position: center;
      filter: blur(2px) brightness(0.8);
    }

    .car-badge {
      position: relative;
      z-index: 1;
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: 2px;
      color: #fff;
      padding: 0.4vh 1vh;
      background: rgba(44, 57, 48, 0.55);
      border: 1px solid rgba(255, 255, 255, 0.35);
      border-radius: 0.6vh;
      backdrop-filter: blur(2px);
    }
  }
}

/* Durum panelleri stili */
.battery-panel,
.energy-left-panel,
.energy-used-panel,
.battery-temp-panel,
.motor-temp-panel,
.bms-temp-panel {
  h4 {
    font-size: 0.9rem;
    font-weight: bold;
    color: #2c3930;
    margin: 0.3vh 0; /* 5px yerine 0.3vh */
    padding: 0;
    text-align: center;
  }

  .state-value {
    font-size: 2rem;
    font-weight: bold;
    color: #2c3930;
    margin: 0;
    flex-grow: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

/* Progressbar stilleri */
.progressbar {
  display: flex;
  justify-content: center;
  margin-top: 1vh; /* 10px yerine 1vh */
  gap: 2vh; /* 30px yerine 2vh */
  margin-right: 0;
  padding: 0;

  li.Drive::before {
    background: #ffffff url(../assets/drive.svg) no-repeat center center;
    background-size: 60%;
  }
  li.Drive-active::before {
    background: #2c3930 url(../assets/drive_a.svg) no-repeat center center;
    background-size: 60%;
  }
  li.Reverse::before {
    background: #ffffff url(../assets/reverse.svg) no-repeat center center;
    background-size: 60%;
  }
  li.Reverse-active::before {
    background: #2c3930 url(../assets/reverse_a.svg) no-repeat center center;
    background-size: 60%;
  }
  li.Park::before {
    background: #ffffff url(../assets/park.svg) no-repeat center center;
    background-size: 60%;
  }
  li.Park-active::before {
    background: #2c3930 url(../assets/park_a.svg) no-repeat center center;
    background-size: 60%;
  }
  li.Charge::before {
    background: #ffffff url(../assets/charge.svg) no-repeat center center;
    background-size: 60%;
  }
  li.Charge-active::before {
    background: #2c3930 url(../assets/charge_a.svg) no-repeat center center;
    background-size: 60%;
  }
}

.progressbar-wrapper {
  width: 100%;
  margin-top: 0.5vh; /* 5px yerine 0.5vh */
}

.progressbar li {
  list-style-type: none;
  width: 10%;
  float: left;
  font-size: 11px;
  position: relative;
  text-align: center;
  text-transform: uppercase;
  color: #000000;
}

.progressbar li:before {
  width: 4vh;
  height: 4vh;
  content: "";
  line-height: 60px;
  border: 0.3vh solid #8d6749; /* 3px yerine 0.3vh */
  display: block;
  text-align: center;
  margin: 0 auto 0.5vh auto; /* 5px yerine 0.5vh */
  border-radius: 50%;
  position: relative;
  z-index: 2;
  background-color: #fff;
}

/* Grafik stilleri */
.speed-graph-panel,
.data-graph-panel {
  h4 {
    font-size: 1rem;
    margin: 0.5vh 0;
  }

  .graph {
    width: 100%;
    height: 100%; /* calc kaldırdık, grafik kendi height'ını kullanacak */
    flex-grow: 1;
  }
}

/* Sürücü paneli */
.driver-panel {
  span {
    font-size: 1.2rem;
    font-weight: bold;
  }
}

/* Ekranın tamamına yayılması için global stil */
main {
  overflow: hidden !important; /* Scrollbar'ı engelle */
  padding: 0 !important; /* App.vue'daki padding'i eziyoruz */
}
</style>
