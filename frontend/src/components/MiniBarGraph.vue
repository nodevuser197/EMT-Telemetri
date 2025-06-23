<template>
  <apexchart
    type="area"
    :height="height"
    :width="width"
    :options="chartOptions"
    :series="actualSeries"
  ></apexchart>
</template>

<script>
import VueApexCharts from "vue3-apexcharts";
export default {
  name: "MiniBarGraph",
  components: {
    apexchart: VueApexCharts,
  },
  props: {
    width: String,
    height: String,
    type: String,
    dataName: String,
    defaultData: {
      type: Number,
      default: 0,
    },
    data: {
      type: Number,
      default: 0,
    },
    dataSeries: {
      type: Array,
      default: () => [],
    },
    defcurve: {
      type: String,
      default: "smooth",
    },
  },
  computed: {
    actualSeries() {
      // Eğer dataSeries prop'u geldiyse onu kullan, yoksa varsayılan series'i kullan
      return this.dataSeries && this.dataSeries.length > 0
        ? this.dataSeries
        : this.series;
    },
  },
  data() {
    return {
      exampleSeries: [
        {
          name: "Nominal" + this.dataName,
          data: [75.6, 75.6, 75.6, 75.6],
        },
        {
          name: "Anlık" + this.dataName,
          data: [70.4, 70.2, 69.8, 67],
        },
      ],
      series: [
        {
          name: "Nominal" + this.dataName,
          data: [this.defaultData],
        },
        {
          name: "Anlık" + this.dataName,
          data: [this.defaultData],
        },
      ],
      chartOptions: {
        chart: {
          width: this.width,
          type: "area",
          toolbar: {
            show: false,
          },
        },
        dataLabels: {
          enabled: false,
          value: {
            formatter: function (val) {
              return parseInt(val);
            },
          },
        },
        legend: {
          show: false,
        },
        stroke: {
          curve: this.defcurve,
        },
        xaxis: {
          // show: false,
          // enabled: false,
          // type: "datetime",
          // categories: [
          //   "100",
          //   "200",
          //   "300",
          //   "400",
          //   // "2018-09-19T04:30:00.000Z",
          //   // "2018-09-19T05:30:00.000Z",
          //   // "2018-09-19T06:30:00.000Z",
          // ],
        },
        tooltip: {
          x: {
            format: "HH:mm",
          },
        },
      },
    };
  },
  methods: {
    updateData(newData) {
      //add newdata to array defData and newData
      this.series[0].data.push(this.defaultData);
      this.series[1].data.push[newData];
    },
  },
};
</script>
