<script setup lang="ts">
import { ref } from 'vue'
import { homepageProjectLinks, homepageSourceTribute } from '@/data/homepage'
import { PERSONAL_FULL_NAME, PERSONAL_ROLE, PERSONAL_GITHUB_URL, REPO_URL } from '@/data/constants'
import { inventory } from './world'
defineProps<{ tab: string }>()
defineEmits<{ change: [tab: string] }>()
const group = ref('Backend'),
  selected = ref('')
function changeGroup(name: string) {
  group.value = name
  selected.value = ''
}
const relics = ['🔮', '📜', '💎', '⚙', '🛡', '🗝', '⚡', '🧭']
const tabs = { profile: 'Hồ sơ', skills: 'Kỹ năng', projects: 'Website' }
</script>
<template>
  <section class="cabin">
    <div class="office">
      <button @click="$emit('change', 'profile')">
        <img src="/world/avatar.webp" alt="" /><span
          >{{ PERSONAL_FULL_NAME }}<small>{{ PERSONAL_ROLE }}</small></span
        >
      </button>
    </div>
    <div class="cabinet">
      <nav aria-label="Phòng của Tú">
        <button
          v-for="(label, key) in tabs"
          :key="key"
          :aria-pressed="key === tab"
          @click="$emit('change', key)"
        >
          {{ label }}
        </button>
      </nav>
      <template v-if="tab === 'skills'">
        <h2>Kho kỹ năng</h2>
        <div class="groups">
          <button
            v-for="(_, key) in inventory"
            :key="key"
            :aria-pressed="key === group"
            @click="changeGroup(String(key))"
          >
            {{ key }}
          </button>
        </div>
        <div class="slots">
          <button
            v-for="(info, key, i) in inventory[group]"
            :key="key"
            :aria-pressed="selected === key"
            @click="selected = String(key)"
            :title="info"
          >
            <img v-if="group === 'Backend'" :src="'/world/item' + i + '.webp'" alt="" /><strong
              v-else
              aria-hidden="true"
              >{{ relics[i % relics.length] }}</strong
            >{{ key }}
          </button>
        </div>
        <p class="detail" aria-live="polite">
          {{ selected ? inventory[group]?.[selected] : 'Chọn một vật phẩm để xem công dụng.' }}
        </p>
      </template>
      <template v-else-if="tab === 'projects'">
        <h2>Website mình đã làm</h2>
        <a
          v-for="link in homepageProjectLinks"
          :key="link.url"
          :href="link.url"
          target="_blank"
          rel="noopener noreferrer"
          class="row"
          >{{ link.name }} <span>↗</span></a
        >
      </template>
      <template v-else>
        <h2>Chào bạn, mình là Tú!</h2>
        <p>
          Mình là kỹ sư phần mềm ở Hà Nội, thích làm game và những công cụ nhỏ để dùng cùng bạn bè.
        </p>
        <p>Đây là nhà của mình và CT. Nếu nghe tiếng chuông ngoài sân, thử chạm vào cậu ấy nhé!</p>
        <a class="row" :href="PERSONAL_GITHUB_URL" target="_blank" rel="noopener noreferrer"
          >GitHub của Tú <span>↗</span></a
        >
        <a class="row" :href="REPO_URL" target="_blank" rel="noopener noreferrer"
          >Mã nguồn HACHITU <span>↗</span></a
        >
      </template>
      <a
        class="credit"
        :href="homepageSourceTribute.url"
        target="_blank"
        rel="noopener noreferrer"
        :title="homepageSourceTribute.description"
        >♥ Tri ân J2TEAM Vibe ↗</a
      >
    </div>
  </section>
</template>
<style scoped>
.cabin {
  display: grid;
  grid-template-columns: 44% 56%;
  min-height: min(73dvh, 640px);
}
.office {
  background: url(/world/room.webp) center/cover;
  display: flex;
  align-items: end;
  padding: 4%;
}
.office button {
  display: flex;
  gap: 14px;
  align-items: center;
  border: 2px solid #f3bf63;
  background: #181331f5;
  padding: 9px 18px;
  border-radius: 10px;
  font-weight: bold;
  font-size: 20px;
  text-align: left;
}
small {
  display: block;
  font-size: 13px;
  font-weight: 400;
}
.office img {
  height: 58px;
  border-radius: 6px;
}
.cabinet {
  padding: 26px 6%;
  align-self: center;
  text-align: center;
}
nav,
.groups {
  display: flex;
  gap: 6px;
  justify-content: center;
  flex-wrap: wrap;
}
nav {
  padding-right: 20px;
}
nav button,
.groups button,
.row {
  padding: 8px 12px;
  border: 1px solid #987644;
  border-radius: 8px;
  font-weight: bold;
  background: #211b37;
}
.groups button {
  padding: 7px;
  font-size: 13px;
}
button[aria-pressed='true'],
.row:hover,
button:hover {
  background: #7bf4cf;
  color: #170e30;
}
h2 {
  font-size: clamp(21px, 2.3vw, 32px);
  margin: 19px 0 14px;
}
.slots {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
  margin-top: 16px;
}
.slots button {
  display: grid;
  place-items: center;
  gap: 4px;
  font-size: clamp(11px, 1.2vw, 15px);
  overflow-wrap: anywhere;
  border-radius: 8px;
  padding: 4px 0;
}
.slots img,
.slots strong {
  height: clamp(45px, 10vh, 100px);
  width: 100%;
  object-fit: contain;
  background: #1e1332;
  border: 2px solid #dba853;
  border-radius: 9px;
  image-rendering: pixelated;
}
.slots strong {
  font: bold 28px monospace;
  color: #9fffe2;
  display: grid;
  place-items: center;
  background: linear-gradient(145deg, #4b356a, #16102c);
  text-shadow: 2px 3px #6847b2;
}
p {
  line-height: 1.75;
  margin: 16px 0;
  text-align: left;
}
.detail {
  font-size: 14px;
  text-align: center;
  color: #b8fbe8;
  min-height: 3.5em;
}
.row {
  display: flex;
  justify-content: space-between;
  margin: 7px 0;
}
.credit {
  display: block;
  margin-top: 18px;
  color: #ffdb84;
  font-weight: bold;
}
@media (max-width: 780px) {
  .cabin {
    display: block;
  }
  .office {
    height: 24dvh;
    min-height: 145px;
    background-position: 50% 66%;
    padding: 10px;
  }
  .office button {
    font-size: 16px;
    padding: 5px 10px;
  }
  .office img {
    height: 40px;
  }
  .cabinet {
    padding: 15px 10px;
  }
  nav {
    padding: 0;
  }
  nav button {
    padding: 7px 10px;
    font-size: 14px;
  }
  .groups {
    gap: 3px;
  }
  .groups button {
    font-size: 12px;
    padding: 7px 5px;
  }
  .slots img,
  .slots strong {
    height: 60px;
  }
}
</style>
