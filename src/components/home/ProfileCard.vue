<script setup lang="ts">
import {
  PERSONAL_FULL_NAME,
  PERSONAL_ROLE,
  PERSONAL_EMAIL,
  PERSONAL_PHONE,
  PERSONAL_FACEBOOK_URL,
} from '@/data/constants'
</script>
<template>
  <section class="identity">
    <div class="portrait"><img src="/world/avatar.webp" alt="" /></div>
    <h2>{{ PERSONAL_FULL_NAME }}</h2>
    <span>{{ PERSONAL_ROLE }} · Hà Nội</span>
    <p>
      Chào bạn, mình là Tú! Mình thích làm game và những công cụ nhỏ để dùng cùng bạn bè. Cậu bạn
      lông xù ngoài sân là CT, cún của mình.
    </p>
    <address>
      <a :href="'mailto:' + PERSONAL_EMAIL"><b>Email</b>{{ PERSONAL_EMAIL }}</a>
      <a :href="'tel:' + PERSONAL_PHONE"
        ><b>Điện thoại</b>{{ PERSONAL_PHONE.replace(/(....)(...)(...)/, '$1 $2 $3') }}</a
      >
      <a :href="PERSONAL_FACEBOOK_URL" target="_blank" rel="noopener noreferrer"
        ><b>Facebook</b>@tuhachiz ↗</a
      >
    </address>
  </section>
</template>
<style scoped>
.identity {
  padding: 0 6% 6%;
  text-align: center;
  background: linear-gradient(#452554, #1f1535 65%);
}
.portrait {
  height: clamp(95px, 19dvh, 160px);
  background:
    linear-gradient(transparent 50%, #271938ba),
    url('/world/dusk.webp') 48% 36% / cover;
  margin: 0 calc(-6% / 0.88) 48px;
  position: relative;
  border-bottom: 2px solid #ffb854;
}
img {
  position: absolute;
  left: 50%;
  bottom: -41px;
  translate: -50%;
  width: 88px;
  height: 88px;
  object-fit: cover;
  border: 3px solid #ffce74;
  box-shadow: 0 0 0 5px #311839;
  border-radius: 16px;
  image-rendering: pixelated;
}
h2 {
  font-size: 28px;
  line-height: 1.35;
}
span {
  font-weight: 600;
  font-size: 14px;
  color: #92ead2;
}
p {
  font-size: 15px;
  line-height: 1.65;
  margin: 16px 0;
}
address {
  font-style: normal;
  display: grid;
  gap: 7px;
}
a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  background: #150f2b;
  border: 1px solid #533c69;
  padding: 12px;
  border-radius: 9px;
  font-size: clamp(12px, 3vw, 15px);
  color: #fff3db;
}
b {
  color: #ffce74;
}
a:hover {
  border-color: #ffce74;
}
</style>
