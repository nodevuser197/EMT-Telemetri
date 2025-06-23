<template>
  <div class="main">
    <div class="a-panel">
      <div class="car-state-main">
        <div class="car-image">Not-Loaded Car Image</div>
        <div class="car-gear">
          <div class="progressbar-wrapper">
            <ul class="progressbar">
              <li :class="currentGear === 0 ? 'Drive-active' : 'Drive'">
                Sürüş
              </li>
              <li :class="currentGear === 1 ? 'Reverse-active' : 'Reverse'">
                Geri
              </li>
              <li :class="currentGear === 2 ? 'Park-active' : 'Park'">Park</li>
              <li :class="currentGear === 3 ? 'Charge-active' : 'Charge'">
                Charge
              </li>
            </ul>
          </div>
          <div class="car-general-status"></div>
        </div>
      </div>
      <div class="car-state-main">
        <Speedometer :speedValue="currentSpeed"></Speedometer>
      </div>
      <div class="car-state-map">
        <RaceMap :segment="currentSegment"></RaceMap>
      </div>
    </div>
    <div class="a-panel">
      <div class="car-state-graph">
        <h4>Batarya</h4>
        <MiniBarGraph
          class="graph"
          type="Area"
          width="170"
          height="190"
          dataName="Voltaj"
          :series="exampleVoltageSeries"
        ></MiniBarGraph>
      </div>
      <div class="car-state-graph">
        <h4>Kalan Enerji</h4>
        <MiniBarGraph
          class="graph"
          type="Area"
          width="170"
          height="190"
          dataName="Voltaj"
          :series="examplekWhSeries"
        ></MiniBarGraph>
      </div>
      <div class="car-state-graph">
        <h4>Harcanan Enerji</h4>
        <MiniBarGraph
          class="graph"
          type="Area"
          width="170"
          height="190"
          dataName="Voltaj"
          :series="examplegettedkWhSeries"
        ></MiniBarGraph>
      </div>
      <div class="car-state-graph">
        <h4>Batarya Sıcaklığı</h4>
        <MiniBarGraph
          class="graph"
          type="Area"
          width="170"
          height="190"
          dataName="Voltaj"
          :series="exampleTempBatterySeries"
        ></MiniBarGraph>
      </div>
      <div class="car-state-graph">
        <h4>Motor Sıcaklığı</h4>
        <MiniBarGraph
          class="graph"
          type="Area"
          width="170"
          height="190"
          dataName="Voltaj"
          :series="exampleTempMotorSeries"
        ></MiniBarGraph>
      </div>
      <div class="car-state-graph">
        <h4>BMS Sıcaklığı</h4>
        <MiniBarGraph
          class="graph"
          type="Area"
          width="170"
          height="190"
          dataName="Voltaj"
          :series="exampleTempBMSSeries"
        ></MiniBarGraph>
      </div>
      <!-- <div class="car-state-graph"></div> -->
      <div class="car-state-driver">Sürücü Bilgileri</div>
    </div>
    <div class="a-panel">
      <div class="car-state-accel-graph">
        <h4>Anlık Hız Grafiği</h4>
        <MiniBarGraph
          class="graph"
          type="Area"
          width="800"
          height="230"
          dataName="Voltaj"
          :series="exampleSpeedSeries"
        ></MiniBarGraph>
      </div>
      <div class="car-state-term-graph">
        <h4>Anlık Veri Trafiği</h4>
        <MiniBarGraph
          class="graph"
          type="Area"
          width="800"
          height="230"
          dataName="Voltaj"
          :series="exampleDataRateSeries"
          defcurve="stepline"
        ></MiniBarGraph>
      </div>
    </div>
  </div>
</template>

<script>
// import Speedometer from "@/components/Speedometer.vue";
import Speedometer from "@/components/Speedometer.vue";
import RaceMap from "@/components/RaceMap.vue";
import MiniBarGraph from "@/components/MiniBarGraph.vue";
export default {
  name: "MainTelemView",
  inject: ["socketData", "sendSocketMessage"],
  mounted() {
    console.log("WebSocket bağlantı durumu:", this.socketData.isConnected);
    console.log("WebSocket mesajları:", this.socketData.messages);

    // Mesaj göndermek için
    this.sendSocketMessage({ type: "hello", content: "world" });
  },
  watch: {
    "socketData.messages": {
      handler(newMessages) {
        console.log(
          "Yeni mesaj alındı:",
          newMessages[newMessages.length - 1].value
        );
        // Yeni mesajlar geldiğinde işlemler yapabilirsiniz
        this.currentSpeed[0] = newMessages[newMessages.length - 1].value.speed;
        // yeni gelen veriler her zaman this.examplekWhSeries[1].data dizisinde 0.elemanında olmalı ve önceki element bir sonraki eleman olmalı maksimum dizi boyutu 4 olmalı
        // if (this.examplekWhSeries[1].data.length >= 4) {
        //   this.examplekWhSeries[1].data.pop();
        // }
        // this.examplekWhSeries[1].data.unshift(
        //   newMessages[newMessages.length - 1].value.awaitkWh
        // );
        this.currentSegment = parseInt(
          newMessages[newMessages.length - 1].value.segment,
          10
        );
        console.log("anlık" + this.currentSegment);
        this.updateList(
          this.examplegettedkWhSeries[0].data,
          newMessages[newMessages.length - 1].value.spentedkWh,
          4
        );
        this.updateList(
          this.exampleSpeedSeries[0].data,
          newMessages[newMessages.length - 1].value.speed,
          12
        );
        this.updateList(
          this.examplekWhSeries[1].data,
          newMessages[newMessages.length - 1].value.awaitkWh,
          4
        );
        this.updateList(
          this.exampleVoltageSeries[1].data,
          newMessages[newMessages.length - 1].value.batteryVoltage,
          4
        );
        this.updateList(
          this.exampleTempBatterySeries[1].data,
          newMessages[newMessages.length - 1].value.batteryTemperature,
          4
        );
        this.updateList(
          this.exampleTempMotorSeries[1].data,
          newMessages[newMessages.length - 1].value.motorTemperature,
          4
        );
        this.updateList(
          this.exampleTempBMSSeries[1].data,
          newMessages[newMessages.length - 1].value.bmsTemperature,
          4
        );
        this.updateList(
          this.exampleDataRateSeries[0].data,
          //check size of newMessages[newMessages.length - 1]
          JSON.stringify(newMessages[newMessages.length - 1]).length,
          9
        );
      },
      deep: true,
    },
  },
  components: {
    Speedometer,
    RaceMap,
    MiniBarGraph,
  },
  data() {
    return {
      currentSpeed: [10],
      currentGear: 0,
      currentSegment: 2,
      exampleVoltageSeries: [
        {
          name: "Nominal Voltaj",
          data: [75.6, 75.6, 75.6, 75.6],
        },
        {
          name: "Anlık Voltaj",
          data: [70.4, 70.2, 69.8, 67],
        },
      ],
      examplekWhSeries: [
        {
          name: "Nominal kWh",
          data: [500, 500, 500, 500],
        },
        {
          name: "Anlık kWh",
          data: [0],
        },
      ],
      examplegettedkWhSeries: [
        {
          name: "Anlık kWh",
          data: [0],
        },
      ],
      exampleTempBatterySeries: [
        {
          name: "Nominal Temp",
          data: [34, 34, 34, 34],
        },
        {
          name: "Anlık Temp",
          data: [0],
        },
      ],
      exampleTempMotorSeries: [
        {
          name: "Nominal Temp",
          data: [57, 57, 57, 57],
        },
        {
          name: "Anlık Temp",
          data: [65, 66, 67, 65],
        },
      ],
      exampleTempBMSSeries: [
        {
          name: "Nominal Temp",
          data: [40, 40, 40, 40],
        },
        {
          name: "Anlık Temp",
          data: [0],
        },
      ],
      exampleSpeedSeries: [
        {
          name: "Anlık Speed",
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
    updateList(array, newValue, maxSize) {
      if (array.length >= maxSize) {
        array.pop();
      }
      array.unshift(newValue);
    },
  },
};
</script>

<style lang="scss" scoped>
.main {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  gap: 1vw;
}
// .progressbar li.active:before {
//   background: #55b776 url(../assets/usr.png) no-repeat center center;
//   background-size: 60%;
// }
// .progressbar li::before {
//   background: #fff url(../assets/usr.png) no-repeat center center;
//   background-size: 60%;
// }
//active deactive .svgs on status progressbar
.progressbar {
  display: flex;
  justify-content: center;
  margin-top: 15px;
  gap: 50px;
  margin-right: 40px;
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
  //   background: #ff0000;
  width: 100%;
  //   display: flex;
  //   justify-content: center;
  //   align-items: center;
  //   gap: 100px;
  //   padding-top: 10px;
  //   padding-bottom: 0px;
}

.progressbar li {
  list-style-type: none;
  width: 10%;
  float: left;
  font-size: 12px;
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
  border: 3px solid #8d6749;
  display: block;
  text-align: center;
  margin: 0 auto 5px auto;
  border-radius: 50%;
  position: relative;
  z-index: 2;
  background-color: #fff;
}
h4 {
  color: #2c3930;
}
body {
  background-color: #c13131;
}
.a-panel {
  display: flex;
  //   justify-content: center;
  //   align-items: center;
  flex-direction: row;
  gap: 1vw;
  .speedometer {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 40vh;
    width: 35vw;
    background-color: rgb(226, 186, 43);
    border-radius: 10px;
  }
  .car-state-main {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    height: 40vh;
    width: 30vw;
    // background-color: blueviolet;
    border: 4px solid #8d6749;
    border-radius: 10px;
    //   margin: 0px 0px;
    .car-image {
      width: 28vw;
      height: 30vh;
      display: flex;
      justify-content: center;
      align-items: center;
      font-size: 35px;
      background-image: url("../assets/not-load2.jpg");
      background-size: cover;
      background-position: center;
      filter: blur(2px);
    }
  }
  .car-state-map {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    height: 40vh;
    width: 40vw;
    // background-color: blueviolet;
    border: 4px solid #8d6749;
    border-radius: 10px;
  }
  .car-state-graph {
    display: flex;
    flex-direction: column;
    justify-content: left;
    align-items: center;
    height: 22vh;
    width: 8.45vw;
    border: 4px solid #8d6749;
    border-radius: 10px;
    gap: 0px;
    padding: 0px 0px;
    margin: 0px 0px;
    h4 {
      padding: 0px 0px;
      margin: 5px 0px;
      // transform: rotate(-90deg);
    }
  }
  .car-state-driver {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 22vh;
    width: 37vw;
    border: 4px solid #8d6749;
    border-radius: 10px;
  }
  .car-state-accel-graph {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    height: 28vh;
    width: 50vw;
    border: 4px solid #8d6749;
    border-radius: 10px;
  }
  .car-state-term-graph {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    height: 28vh;
    width: 50vw;
    border: 4px solid #8d6749;
    border-radius: 10px;
  }
}
</style>
