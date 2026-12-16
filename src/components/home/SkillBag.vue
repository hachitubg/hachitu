<script setup lang="ts">
import PixelIcon from './PixelIcon.vue'
import { inventory } from './world'
const icons: Record<string, string> = {
  Backend: 'coffee',
  'Dữ liệu': 'book',
  'Hạ tầng': 'bolt',
  AI: 'gem',
  Web: 'leaf',
}
</script>
<template>
  <section class="inventory">
    <h2><PixelIcon name="bag" />Túi kỹ năng</h2>
    <div class="groups">
      <article v-for="(skills, group) in inventory" :key="group">
        <h3>
          <PixelIcon :name="icons[group] ?? 'bag'" />{{ group
          }}<span>{{ Object.keys(skills).length }}</span>
        </h3>
        <dl>
          <div v-for="(description, skill) in skills" :key="skill">
            <dt>{{ skill }}</dt>
            <dd>{{ description }}</dd>
          </div>
        </dl>
      </article>
    </div>
  </section>
</template>
<style scoped>
.groups {
  margin-top: 14px;
  display: grid;
  gap: 14px;
}
article {
  background: white;
  border: 1px solid var(--color-border-default);
  border-radius: 14px;
  padding: 0 16px;
  box-shadow: 0 2px #3823540a;
}
h3 {
  display: flex;
  align-items: center;
  gap: 10px;
  --size: 24px;
  padding: 12px 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--color-accent-coral);
}
span {
  font-size: 13px;
  min-width: 25px;
  text-align: center;
  border-radius: 8px;
  background: var(--color-bg-elevated);
  margin-left: auto;
  padding: 2px 6px;
}
dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 22px;
}
dl > div {
  padding: 10px 0;
  border-top: 1px solid #eeeaf5;
}
dt {
  font-weight: 600;
}
dd {
  font-size: 14px;
  line-height: 1.5;
  color: var(--color-text-secondary);
  margin-top: 2px;
}
@media (max-width: 600px) {
  dl {
    display: block;
  }
  dl > div {
    display: grid;
    grid-template-columns: 36% 1fr;
    gap: 10px;
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  dd {
    margin: 0;
  }
  article {
    padding-inline: 12px;
  }
}
@media (max-width: 370px) {
  dl > div {
    display: block;
  }
}
</style>
