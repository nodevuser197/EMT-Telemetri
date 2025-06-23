<template>
  <!-- <div class="home">
    <img alt="Vue logo" src="../assets/logo.png">
    <HelloWorld msg="Welcome to Your Vue.js App"/>
  </div> -->
  <!-- <Graph type="area" height="500" :width="width" :tooltip></Graph>="areaToolTip" /> -->
</template>
a
<script>
// @ is an alias to /src
import Graph from "@/components/Graph.vue";
import HelloWorld from "@/components/HelloWorld.vue";

export default {
  name: "HomeView",
  components: {
    Graph,
  },
  data() {
    return {
      width: "500",
      areaToolTip: {
        x: {
          format: "yy/MM/dd mm:HH",
        },
      },
    };
  },
};
</script>
