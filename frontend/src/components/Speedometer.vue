<template>
  <div class="mainer-context">
    <!-- <h3>Gaz Pedalı Gücü</h3> -->
    <!-- <h3>Fren Pedalı Gücü</h3> -->
  </div>
  <div class="chart-wrapper">
    <!-- <apexcharts
      type="radialBar"
      height="350"
      :options="strokeChartOptions"
      :series="stroke"
    ></apexcharts> -->
    <apexcharts
      type="radialBar"
      height="350"
      :options="speedChartOptions"
      :series="speedValue"
    ></apexcharts>
    <!-- <apexcharts
      class="brake"
      type="radialBar"
      height="450"
      :options="brakeChartOptions"
      :series="brake"
    >
    </apexcharts>
    <apexcharts
      class="accelator"
      type="radialBar"
      height="450"
      :options="accelatorChartOptions"
      :series="accelator"
    >
    </apexcharts> -->
  </div>
</template>

<script>
import VueApexCharts from "vue3-apexcharts";
export default {
  name: "Speedometer",
  components: {
    apexcharts: VueApexCharts,
  },
  props: {
    value: {
      type: Number,
      default: 0,
    },
    speedValue: {
      type: Number,
      default: [0],
    },
  },
  data() {
    return {
      speed: [10],
      stroke: [10],
      brake: [20],
      accelator: [30],
      accelatorChartOptions: {
        // colors: "#000",
        chart: {
          height: 960,
          width: 960,
          type: "radialBar",
          toolbar: {
            show: false,
          },
        },
        plotOptions: {
          radialBar: {
            startAngle: -125,
            endAngle: -10,
            track: {
              background: "#EAE4DD",
              strokeWidth: "100%",
              //   color: "#fff",
              margin: 40, // margin is in pixels
              dropShadow: {
                enabled: true,
                top: 3,
                left: 0,
                blur: 8,
                opacity: 0.3,
              },
            },
            dataLabels: {
              show: false,
              name: {
                offsetY: -90,
                offsetX: -100,
                show: true,
                color: "#088",
                fontSize: "20px",
              },
              value: {
                formatter: function (val) {
                  return parseInt(val);
                },
                color: "#010",
                fontSize: "36px",
                show: false,
              },
            },
          },
        },
        fill: {
          type: "gradient",
          gradient: {
            shade: "dark",
            type: "vertical",
            shadeIntensity: 0.5,
            gradientToColors: ["#E03E36"],
            inverseColors: false,
            opacityFrom: 1,
            opacityTo: 1,
            stops: [0, 100],
          },
        },
        colors: ["#F9CB43"],
        stroke: {
          lineCap: "round",
        },
        labels: ["Rejeneratif Fren Oranı"],
      },
      brakeChartOptions: {
        // colors: "#000",
        chart: {
          reverse: true,
          height: 960,
          width: 960,
          type: "radialBar",
          toolbar: {
            show: false,
          },
        },
        plotOptions: {
          radialBar: {
            reverse: true,
            invert: true,
            startAngle: 10,
            endAngle: 125,
            track: {
              background: "#EAE4DD",
              strokeWidth: "100%",
              //   color: "#fff",
              margin: 40, // margin is in pixels
              dropShadow: {
                enabled: true,
                top: 3,
                left: 0,
                blur: 8,
                opacity: 0.3,
              },
            },
            dataLabels: {
              show: false,
              name: {
                offsetY: -90,
                offsetX: -100,
                show: true,
                color: "#088",
                fontSize: "20px",
              },
              value: {
                formatter: function (val) {
                  return parseInt(val);
                },
                color: "#010",
                fontSize: "36px",
                show: false,
              },
            },
          },
        },
        fill: {
          type: "gradient",
          gradient: {
            shade: "dark",
            type: "horizontal",
            shadeIntensity: 0.5,
            gradientToColors: ["#E03E36"],
            inverseColors: false,
            opacityFrom: 1,
            opacityTo: 1,
            stops: [0, 100],
          },
        },
        stroke: {
          lineCap: "round",
        },
        labels: ["Fren Oranı"],
        colors: ["#700961"],
      },
      speedChartOptions: {
        chart: {
          height: 350,
          width: 350,
          type: "radialBar",
          toolbar: {
            show: false,
          },
        },
        plotOptions: {
          radialBar: {
            startAngle: -125,
            endAngle: 125,
            hollow: {
              margin: 0,
              size: "80%",
              background: "#fff",
              image: undefined,
              imageOffsetX: 0,
              imageOffsetY: 0,
              position: "front",
              dropShadow: {
                enabled: true,
                top: 3,
                left: 0,
                blur: 8,
                opacity: 0.3,
              },
            },
            track: {
              background: "#EAE4DD",
              strokeWidth: "90%",
              margin: 0, // margin is in pixels
              dropShadow: {
                enabled: true,
                top: -3,
                left: 0,
                blur: 4,
                opacity: 0.7,
              },
            },
            dataLabels: {
              show: true,
              name: {
                offsetY: -10,
                show: true,
                color: "#088",
                fontSize: "27px",
              },
              value: {
                formatter: function (val) {
                  return parseInt(val);
                },
                color: "#010",
                fontSize: "36px",
                show: true,
              },
            },
          },
        },
        fill: {
          type: "gradient",
          gradient: {
            shade: "dark",
            type: "vertical",
            shadeIntensity: 0.8,
            gradientToColors: ["#4C585B"],
            inverseColors: false,
            opacityFrom: 1,
            opacityTo: 1,
            stops: [0, 100],
          },
        },
        stroke: {
          lineCap: "round",
        },
        labels: ["Hız"],
      },
      strokeChartOptions: {
        chart: {
          height: 350,
          width: 350,
          type: "radialBar",
          toolbar: {
            show: false,
          },
        },
        plotOptions: {
          radialBar: {
            startAngle: 135,
            endAngle: 225,
            hollow: {
              margin: 0,
              size: "75%",
              background: "#fff",
              image: undefined,
              imageOffsetX: 0,
              imageOffsetY: 0,
              position: "front",
              dropShadow: {
                enabled: true,
                top: 3,
                left: 0,
                blur: 4,
                opacity: 0.5,
              },
            },
            track: {
              background: "#EAE4DD",
              strokeWidth: "67%",
              margin: 0, // margin is in pixels
              dropShadow: {
                enabled: true,
                top: -3,
                left: 0,
                blur: 4,
                opacity: 0.7,
              },
            },
            dataLabels: {
              show: true,
              name: {
                offsetY: 150,
                show: true,
                color: "#654520",
                fontSize: "25px",
              },
              value: {
                formatter: function (val) {
                  return "%" + parseInt(val);
                },
                offsetY: 160,
                color: "#111",
                fontSize: "23px",
                show: true,
              },
            },
          },
        },
        fill: {
          type: "gradient",
          gradient: {
            shade: "dark",
            type: "horizontal",
            shadeIntensity: 0.5,
            gradientToColors: ["#7E5CAD"],
            inverseColors: true,
            opacityFrom: 1,
            opacityTo: 1,
            stops: [0, 100],
          },
        },
        stroke: {
          lineCap: "round",
        },
        labels: ["Rejeneratif Fren Oranı"],
      },
    };
  },
};
</script>

<style lang="scss" scoped>
.chart-wrapper {
  position: relative;
  width: 300px;
  height: 330px;
  /* Wrapper için genişlik & yükseklik ayarı yapmadan içerikleri konumlandırıyoruz. */
}
.chart-wrapper > * {
  position: absolute;
  top: 0;
  left: 0;
}
.brake {
  position: relative;
  width: 450px;
  height: 300px;
  top: -80px;
  left: -70px;
}
.accelator {
  position: absolute;
  width: 450px;
  height: 300px;
  top: -80px;
  left: -70px;
}
.mainer-context {
  display: flex;
  flex-direction: row;
  justify-content: space-around;
  align-items: center;
  width: 140%;
}
</style>
