<template>
  <!-- <div>
    <apexchart
      :width="width"
      :height="height"
      :type="type"
      :options="options"
      :series="series"
    ></apexchart>
  </div> -->
</template>

<script>
import VueApexCharts from "vue3-apexcharts";
export default {
  name: "Graph",
  props: {
    // width: String,
    // height: String,
    // type: String,
    // data: Object,
    // id: String,
    // tooltip: Object,
  },
  components: {
    apexchart: VueApexCharts,
  },
  data() {
    return {
      options: {
        chart: {
          height: 300,
          id: "vuechart-example",
          type: "area",
        },
        dataLabels: {
          enabled: false,
        },
        stroke: {
          curve: "smooth",
        },
        xaxis: {
          type: "datetime",
          categories: [
            "2018-09-19T00:00:00.000Z",
            "2018-09-19T01:30:00.000Z",
            "2018-09-19T02:30:00.000Z",
            "2018-09-19T03:30:00.000Z",
            "2018-09-19T04:30:00.000Z",
            "2018-09-19T05:30:00.000Z",
            "2018-09-19T06:30:00.000Z",
          ],
        },
        tooltip: this.tooltip || {
          x: {
            format: "dd/MM/yy HH:mm",
          },
        },
      },
      series: [
        {
          name: "series1",
          data: [30, 40, 45, 50, 49, 60, 70, 91],
        },
        {
          name: "series2",
          data: [11, 32, 45, 32, 34, 52, 41],
        },
      ],
    };
  },
};
</script>

<style lang="scss" scoped></style>
