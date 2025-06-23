<template>
  <div id="map" style="height: 500px; width: 100%"></div>
</template>

<script>
import "leaflet/dist/leaflet.css";
import * as L from "leaflet";

export default {
  name: "RaceMap",
  props: {
    segment: {
      type: Number,
    },
  },
  data() {
    return {
      map: null,
      racerMarker: null,
      trackCoordinates: [
        [40.787436, 29.451071],
        [40.787434, 29.451315],
        [40.787355, 29.451512],
        [40.787256, 29.451922],
        [40.787143, 29.452188],
        [40.786857, 29.452356],
        [40.786741, 29.452439],
        [40.786635, 29.452624],
        [40.786427, 29.452713],
        [40.786055, 29.452777],
        [40.785964, 29.452873],
        [40.785872, 29.453364],
        [40.78578, 29.453862],
        [40.786002, 29.454353],
        [40.786355, 29.454831],
        [40.786818, 29.455163],
        [40.787065, 29.455571],
        [40.787171, 29.456133],
        [40.787287, 29.45709],
        [40.787321, 29.457791],
        [40.787601, 29.457677],
        [40.788156, 29.457338],
        [40.788504, 29.457128],
        [40.788311, 29.45626],
        [40.788036, 29.454487],
        [40.787654, 29.452197],
        [40.787567, 29.451348],
      ],
    };
  },
  watch: {
    segment(newSegment) {
      // Segment değiştiğinde haritadaki işaretçiyi güncelle
      if (this.racerMarker && this.trackCoordinates[newSegment]) {
        console.log("Harita işaretçisi güncelleniyor:", newSegment);
        this.racerMarker.setLatLng(this.trackCoordinates[newSegment]);
      }
    },
  },
  mounted() {
    this.$nextTick(() => {
      // 🌍 Haritayı başlat
      this.map = L.map("map").setView([40.787436, 29.455071], 16);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(
        this.map
      );

      // 🏁 Yarış pistini çiz
      var trackPath = L.polyline(this.trackCoordinates, {
        color: "RED",
        weight: 5,
        opacity: 0.7,
        dashArray: "5, 10",
      }).addTo(this.map);

      // 🏎 Yarışçı işaretçisi
      this.racerMarker = L.marker(this.trackCoordinates[this.segment || 0], {
        icon: L.icon({
          iconUrl:
            "https://e7.pngegg.com/pngimages/136/532/png-clipart-car-electric-vehicle-green-vehicle-computer-icons-car-text-logo.png",
          iconSize: [30, 30],
        }),
      })
        .addTo(this.map)
        .bindPopup("🚗 Yarışçı");
    });
  },
};
</script>

<style scoped>
#map {
  /* Harita yüksekliği ve genişliği isteğe göre ayarlanabilir. */
  height: 500px;
  width: 100%;
}
</style>
