<template>
  <div class="recording-status" v-if="isConnected">
    <div class="status-indicator" :class="{ recording: isRecording }"></div>
    <span>{{ isRecording ? "Kayıt Yapılıyor..." : "Kayıt Beklemede" }}</span>
    <span v-if="isRecording" class="current-file">{{ currentFilename }}</span>
  </div>
</template>

<script>
export default {
  name: "RecordingStatus",
  props: {
    isConnected: {
      type: Boolean,
      default: false,
    },
    isRecording: {
      type: Boolean,
      default: false,
    },
    currentFilename: {
      type: String,
      default: null,
    },
  },
};
</script>

<style scoped>
.recording-status {
  display: flex;
  align-items: center;
  margin-bottom: 1.5rem;
  padding: 0.75rem;
  background-color: rgba(0, 0, 0, 0.05);
  border-radius: 8px;
}

.status-indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background-color: #888;
  margin-right: 10px;
  transition: background-color 0.3s ease;
}

.status-indicator.recording {
  background-color: #ff0000;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
  100% {
    opacity: 1;
  }
}

.current-file {
  margin-left: 12px;
  font-style: italic;
  color: #666;
}
</style>
