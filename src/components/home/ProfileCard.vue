<script setup lang="ts">
import PixelArt from './PixelArt.vue'
import {
  PERSONAL_FULL_NAME,
  PERSONAL_ROLE,
  PERSONAL_EMAIL,
  PERSONAL_PHONE,
  PERSONAL_FACEBOOK_URL,
  PERSONAL_GITHUB_URL,
} from '@/data/constants'
</script>
<template>
  <section class="identity">
    <div class="portrait"><PixelArt art="dusk" /><PixelArt class="avatar" art="portrait" /></div>
    <h2>{{ PERSONAL_FULL_NAME }}</h2>
    <span>{{ PERSONAL_ROLE }} · Hà Nội</span>
    <p>
      Chào bạn, mình là Tú! Mình thích biến những việc cả nhóm hay làm, từ chia tiền ăn đến ghi điểm
      lúc chơi bài, thành những ứng dụng nhỏ. Còn cậu bạn lông xù ngoài sân là CT, cún của mình.
    </p>
    <address>
      <a :href="'mailto:' + PERSONAL_EMAIL"><b>Email</b>{{ PERSONAL_EMAIL }}</a>
      <a :href="'tel:' + PERSONAL_PHONE"
        ><b>Điện thoại</b>{{ PERSONAL_PHONE.replace(/(....)(...)(...)/, '$1 $2 $3') }}</a
      >
      <a :href="PERSONAL_FACEBOOK_URL" target="_blank" rel="noopener noreferrer"
        ><b>Facebook</b>@tuhachiz ↗︎</a
      >
      <a :href="PERSONAL_GITHUB_URL" target="_blank" rel="noopener noreferrer"
        ><b>GitHub</b>@hachitubg ↗︎</a
      >
    </address>
  </section>
</template>
<style scoped>
.portrait {
  position: relative;
  margin: calc(-1 * var(--pad)) calc(-1 * var(--pad)) 45px;
  height: 104px;
}
.portrait .avatar {
  position: absolute;
  bottom: -36px;
  left: var(--pad);
  width: 82px;
  height: 82px;
  border: 4px solid white;
  border-radius: 18px;
  box-shadow: 0 3px 10px #24153626;
  background: var(--color-bg-elevated);
}
.identity > span {
  color: var(--color-accent-coral);
  font-weight: 600;
}
p {
  margin: 16px 0;
  color: var(--color-text-secondary);
  line-height: 1.65;
}
address {
  font-style: normal;
  border: 1px solid var(--color-border-default);
  background: white;
  border-radius: 12px;
  padding: 0 14px;
}
a {
  display: flex;
  gap: 6px;
  justify-content: space-between;
  flex-wrap: wrap;
  align-items: center;
  padding: 12px 0;
  font-size: 14px;
  overflow-wrap: anywhere;
  color: var(--color-accent-coral);
}
a + a {
  border-top: 1px solid var(--color-border-default);
}
a:hover {
  text-decoration: underline;
}
b {
  font-weight: 600;
  color: var(--color-text-secondary);
}
</style>
