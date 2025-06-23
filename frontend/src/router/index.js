import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import MainTelemView from "@/views/MainTelemView.vue";
import BatteryPackTelemView from "@/views/BatteryPackTelemView.vue";
import RaceProfiliesTelemView from "@/views/RaceProfiliesTelemView.vue";
import SettingsView from "@/views/SettingsView.vue";

const routes = [
  {
    path: "/",
    name: "home",
    component: MainTelemView,
  },
  {
    path: "/batteryView",
    name: "batteryView",
    component: BatteryPackTelemView,
  },
  {
    path: "/raceProfiles",
    name: "raceProfiles",
    component: RaceProfiliesTelemView,
  },
  {
    path: "/settings",
    name: "settings",
    component: SettingsView,
  },
  {
    path: "/about",
    name: "about",
    // route level code-splitting
    // this generates a separate chunk (about.[hash].js) for this route
    // which is lazy-loaded when the route is visited.
    component: function () {
      return import(/* webpackChunkName: "about" */ "../views/AboutView.vue");
    },
  },
];

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes,
});

export default router;
