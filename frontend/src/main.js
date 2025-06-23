import { createApp } from "vue";
import App from "./App.vue";
import router from "./router";
import VueApexCharts from "vue3-apexcharts";
import "leaflet/dist/leaflet.css"; // Leaflet CSS dosyasını import et

createApp(App).use(router).use(VueApexCharts).mount("#app");
