<script setup lang="ts">
import { Icon } from '@iconify/vue'
defineProps<{ busy: boolean }>()
defineEmits(['choose', 'camera', 'sample', 'collage'])
</script>
<template>
  <div class="welcome">
    <div class="intro">
      <button
        type="button"
        class="stack"
        :disabled="busy"
        aria-label="Mở ảnh mẫu để chỉnh sửa"
        @click="$emit('sample')"
      >
        <img v-for="n in 3" :key="n" src="/hachi-studio/coast.webp" alt="" draggable="false" />
        <span>Thử ảnh mẫu <Icon icon="lucide:arrow-up-right" width="16" /></span>
      </button>
      <div class="start-actions">
        <div class="eyebrow"><Icon icon="lucide:aperture" width="18" />HACHITU STUDIO</div>
        <h1>Chỉnh ảnh theo <br />cách của bạn.</h1>
        <p class="desktop">
          Kéo ảnh vào đây hoặc dán từ bộ nhớ tạm bằng <kbd>Ctrl</kbd> + <kbd>V</kbd>.
        </p>
        <button class="primary" :disabled="busy" @click="$emit('choose')">
          <Icon icon="lucide:image-plus" width="21" />Chọn ảnh hoặc video
        </button>
        <div class="extras">
          <button :disabled="busy" @click="$emit('camera')">
            <Icon icon="lucide:camera" width="19" />Chụp ảnh
          </button>
          <button :disabled="busy" @click="$emit('collage')">
            <Icon icon="lucide:panels-top-left" width="19" />Ghép ảnh
          </button>
        </div>
        <small
          ><Icon icon="lucide:lock-keyhole" width="14" />Ảnh được xử lý ngay trên thiết bị.</small
        >
      </div>
    </div>
  </div>
</template>
<style scoped>
.welcome {
  position: absolute;
  inset: 0;
  overflow: auto;
  background: radial-gradient(ellipse at 22% 46%, #e1d8fa, transparent 55%), #f8f7fb;
  display: flex;
}
.intro {
  margin: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(70px, 10vw, 180px);
  padding: 52px 32px;
  width: 100%;
  color: #211c30;
}
.stack {
  flex: none;
  position: relative;
  width: min(25vw, 39dvh, 380px);
  aspect-ratio: 4/5;
  isolation: isolate;
}
.stack img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border: 6px solid white;
  border-radius: 20px;
  box-shadow: 0 16px 35px #26183926;
  transition: transform 0.35s;
}
.stack img:first-child {
  transform: translate(-18%, 3%) rotate(-13deg);
  filter: grayscale(1);
}
.stack img:nth-child(2) {
  transform: translate(18%, 3%) rotate(13deg);
  filter: sepia(0.48) saturate(1.6);
}
.stack:hover img:first-child {
  transform: translate(-23%, 4%) rotate(-17deg);
}
.stack:hover img:nth-child(2) {
  transform: translate(23%, 4%) rotate(17deg);
}
.stack span,
.eyebrow,
small,
.start-actions button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.stack span {
  position: absolute;
  bottom: 6%;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  border-radius: 30px;
  background: #171421bd;
  color: white;
  padding: 10px 16px;
  font-size: 13px;
  backdrop-filter: blur(10px);
}
.start-actions {
  width: min(39vw, 400px);
}
.eyebrow {
  justify-content: start;
  color: #6740bf;
  letter-spacing: 0.16em;
  font-weight: 750;
  font-size: 12px;
}
h1 {
  font-weight: 800;
  letter-spacing: -0.05em;
  font-size: clamp(36px, 4vw, 56px);
  line-height: 1.15;
  margin: 16px 0;
}
p {
  line-height: 1.8;
  font-size: 15px;
  color: #615b74;
  max-width: 35ch;
}
kbd {
  background: #fff;
  border: 1px solid #dcd7e8;
  border-radius: 6px;
  padding: 2px 6px;
  font-size: 13px;
}
.start-actions button {
  width: 100%;
  font-size: 15px;
  font-weight: 600;
  border: 1px solid #dcd7e8;
  background: white;
  min-height: 48px;
  transition: filter 0.18s;
}
.start-actions button:hover {
  filter: brightness(0.96);
}
.start-actions button.primary {
  background: #6740bf;
  color: white;
  min-height: 54px;
  margin: 26px 0 12px;
  border: 0;
  box-shadow: 0 6px 15px #5731b824;
}
.extras {
  display: flex;
  gap: 10px;
}
small {
  font-size: 13px;
  margin-top: 22px;
  color: #686178;
}
@media (max-width: 760px) and (orientation: portrait), (max-width: 600px) {
  .intro {
    flex-direction: column;
    gap: clamp(26px, 5dvh, 48px);
    padding: 24px 18px;
  }
  .stack {
    width: min(53vw, 30dvh);
  }
  .stack img {
    border-width: 4px;
    border-radius: 14px;
  }
  .start-actions {
    width: min(100%, 380px);
    text-align: center;
  }
  .eyebrow,
  .desktop {
    display: none;
  }
  h1 {
    font-size: clamp(26px, 7.5vw, 36px);
    margin: 0;
  }
  .start-actions button.primary {
    margin: 18px 0 10px;
  }
  .start-actions button {
    font-size: 14px;
  }
  small {
    font-size: 12px;
    margin-top: 14px;
  }
}
@media (orientation: landscape) and (max-height: 540px) {
  .intro {
    padding: 16px;
    gap: 8vw;
  }
  .desktop,
  .eyebrow,
  small {
    display: none;
  }
  h1 {
    font-size: 26px;
    margin: 0;
  }
  .start-actions {
    width: 50vw;
  }
  .start-actions button.primary {
    margin-top: 12px;
  }
}
</style>
