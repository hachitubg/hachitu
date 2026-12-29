<script setup lang="ts">
import { computed, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { textContrast, textFonts, themes, type Layer } from '../utils/decorations'
import { skies } from '../utils/weather'
const item = defineModel<Layer>({ required: true })
defineProps<{ layers: Layer[] }>()
defineEmits<{ add: []; remove: []; select: [layer: Layer]; front: [] }>()
const colors = [
  '#ffffff',
  '#171620',
  '#ffd554',
  '#ff7854',
  '#ff458d',
  '#c594ff',
  '#68bcff',
  '#62e4be',
]
const tab = ref<'font' | 'color' | 'style' | 'size'>('font')
const tabs = [
  ['font', 'Phông', 'type'],
  ['color', 'Màu', 'palette'],
  ['style', 'Nền', 'square-dashed'],
  ['size', 'Cỡ chữ', 'scaling'],
] as const
const styleOptions = [
  ['plain', 'Thường'],
  ['label', 'Có nền'],
  ['outline', 'Viền'],
] as const
const alignments = [
  ['left', 'Căn trái'],
  ['center', 'Căn giữa'],
  ['right', 'Căn phải'],
] as const
const text = computed(() => item.value.kind === 'text')
const entry = ref<HTMLTextAreaElement>()
function dismissKeyboard(event: MouseEvent) {
  if (event.target !== entry.value) entry.value?.blur()
}
const background = computed(() => tab.value === 'style')
const paint = computed({
  get: () => (background.value ? item.value.backgroundColor : item.value.color),
  set: (color: string | null) => {
    if (background.value) {
      item.value.backgroundColor = color
      item.value.style = 'label'
    } else if (color) item.value.color = color
  },
})
</script>
<template>
  <div
    :class="{ styling: background && text && item.text.trim() }"
    class="editor"
    @click.capture="dismissKeyboard"
  >
    <div class="row main-row">
      <textarea
        v-if="text"
        ref="entry"
        id="photo-text"
        v-model="item.text"
        rows="1"
        maxlength="180"
        aria-label="Chữ trên ảnh"
        placeholder="Chạm để nhập chữ…"
        @keydown.ctrl.enter.prevent="($event.target as HTMLTextAreaElement).blur()"
      />
      <input
        v-else-if="item.kind === 'time'"
        type="time"
        aria-label="Giờ trên ảnh"
        v-model="item.text"
      />
      <input
        v-else-if="item.kind === 'place'"
        aria-label="Địa điểm trên ảnh"
        v-model="item.text"
        maxlength="50"
      />
      <input
        v-else-if="item.kind === 'weather'"
        aria-label="Thời tiết trên ảnh"
        v-model="item.text"
        maxlength="16"
      />
      <span v-else class="symbol">{{ item.text }}</span>
      <button
        class="add"
        :aria-label="text ? 'Thêm dòng chữ mới' : 'Thêm sticker khác'"
        @click="$emit('add')"
      >
        <Icon icon="lucide:plus" width="18" />
      </button>
      <button class="trash" :aria-label="text ? 'Xóa chữ' : 'Xóa sticker'" @click="$emit('remove')">
        <Icon icon="lucide:trash-2" width="18" />
      </button>
    </div>
    <template v-if="text">
      <div class="row tabs">
        <button
          v-for="[key, name, icon] in tabs"
          :key="key"
          :aria-pressed="tab === key"
          @click="tab = key"
        >
          <Icon :icon="'lucide:' + icon" width="15" />{{ name }}
        </button>
      </div>
      <div v-if="tab === 'font'" class="row strip fonts" aria-label="Phông chữ">
        <button
          v-for="font in textFonts"
          :key="font.id"
          :aria-pressed="item.font === font.id"
          :style="{ fontFamily: font.family, fontWeight: font.weight }"
          @click="item.font = font.id"
        >
          {{ font.name }}
        </button>
      </div>
      <div v-if="tab === 'style'" class="row styles">
        <button
          v-for="[key, name] in styleOptions"
          :key="key"
          :aria-pressed="item.style === key"
          @click="item.style = key"
        >
          {{ name }}
        </button>
        <button
          v-for="[key, name] in alignments"
          :key="key"
          :aria-label="name"
          :aria-pressed="item.align === key"
          @click="item.align = key"
        >
          <Icon :icon="'lucide:align-' + key" width="17" />
        </button>
      </div>
      <div
        v-if="tab === 'color' || background"
        :key="tab"
        class="row strip colors"
        role="group"
        :aria-label="background ? 'Màu nền chữ' : 'Màu chữ'"
      >
        <button
          v-if="background"
          class="automatic"
          :aria-pressed="item.style === 'label' && paint === null"
          aria-label="Màu nền tự động"
          @click="paint = null"
        >
          Tự động
        </button>
        <label class="picker">
          <span
            v-if="paint && !colors.includes(paint) && (!background || item.style === 'label')"
            :style="{ background: paint }"
          />
          <input
            type="color"
            :aria-label="background ? 'Chọn màu nền tùy ý' : 'Chọn màu chữ tùy ý'"
            :value="paint ?? textContrast(item.color)"
            @input="paint = ($event.target as HTMLInputElement).value"
          />
        </label>
        <button
          v-for="color in colors"
          :key="color"
          :style="{ background: color }"
          :aria-label="(background ? 'Màu nền ' : 'Màu chữ ') + color"
          :aria-pressed="(!background || item.style === 'label') && paint === color"
          @click="paint = color"
        />
      </div>
      <label class="row" v-if="tab === 'style' && item.style === 'label'"
        >Độ mờ nền<input
          id="text-opacity"
          type="range"
          min="0"
          max="100"
          :value="100 - item.backgroundOpacity"
          @input="item.backgroundOpacity = 100 - Number(($event.target as HTMLInputElement).value)"
        /><output>{{ 100 - item.backgroundOpacity }}%</output></label
      >
    </template>
    <template v-else-if="item.kind !== 'emoji'">
      <div v-if="item.kind === 'weather'" class="row strip skies">
        <button
          v-for="sky in skies"
          :key="sky"
          :aria-pressed="item.icon === sky"
          @click="item.icon = sky"
        >
          {{ sky }}
        </button>
      </div>
      <div class="row themes">
        <button
          v-for="(name, i) in themes"
          :key="name"
          :aria-pressed="item.theme === i"
          @click="item.theme = i"
        >
          {{ name }}
        </button>
      </div>
    </template>
    <div v-if="!text || tab === 'size'" class="ranges">
      <label class="row"
        >Kích cỡ<input
          id="text-size"
          type="range"
          min="1"
          max="40"
          step=".1"
          v-model.number="item.size"
        /><output>{{ item.size.toFixed(1) }}</output></label
      >
      <label class="row"
        >Góc xoay<input
          type="range"
          min="-180"
          max="180"
          step="1"
          v-model.number="item.angle"
        /><output>{{ Math.round(item.angle) }}°</output></label
      >
    </div>
    <div class="row layer-list" v-if="layers.length > 1">
      <div class="row strip">
        <button
          v-for="layer in layers"
          :key="layer.id"
          @click="$emit('select', layer)"
          :aria-pressed="layer.id === item.id"
        >
          {{ layer.icon }} {{ layer.text.trim() || 'Chữ mới' }}
        </button>
      </div>
      <button
        aria-label="Đưa lên trên cùng"
        title="Đưa lên trên cùng"
        @click="$emit('front')"
        :disabled="layers[layers.length - 1] === item"
      >
        <Icon icon="lucide:bring-to-front" width="18" />
      </button>
    </div>
    <p>Kéo để di chuyển · Xoay và đổi cỡ bằng hai ngón hoặc nút ở góc.</p>
  </div>
</template>
<style scoped>
.editor {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 9px;
  font-size: 13px;
  padding-top: 4px;
}
.row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 38px;
  border-radius: 11px;
  font-weight: 600;
  padding: 0 10px;
  white-space: nowrap;
  background: #f5f4fa;
  color: #4f4862;
}
button:disabled {
  opacity: 0.4;
}
button[aria-pressed='true'] {
  background: #ede6ff;
  color: #5931b6;
  box-shadow: inset 0 0 0 1.5px #8059d5;
}
.main-row button,
.layer-list > button {
  width: 40px;
  height: 40px;
  flex: none;
}
.main-row input,
textarea,
.symbol {
  min-width: 0;
  width: 0;
  flex: 1;
  border-radius: 12px;
  border: 1px solid #e0dce9;
  background: #faf9fd;
  outline-color: #7650c7;
  font-size: 16px;
  padding: 9px 12px;
  line-height: 1.45;
  min-height: 42px;
}
textarea {
  resize: vertical;
  max-height: 96px;
  field-sizing: content;
}
.symbol {
  font-size: 24px;
  padding-block: 3px;
}
.trash {
  color: #b52d4b;
  background: #ffeff3;
}
.add {
  background: #eee8ff;
  color: #5932b0;
}
.tabs {
  gap: 2px;
  background: #f5f4fa;
  border-radius: 14px;
  padding: 3px;
}
.tabs button,
.themes button,
.styles button {
  flex: auto;
  padding: 0 4px;
  font-size: 12px;
  min-height: 36px;
}
.tabs button[aria-pressed='true'] {
  background: #fff;
  box-shadow: 0 1px 5px #2720461f;
}
.strip {
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  padding: 3px 1px;
}
.strip button {
  flex: none;
}
.fonts {
  flex-wrap: wrap;
}
.fonts button {
  font-size: 16px;
  min-height: 44px;
  padding-inline: 13px;
}
.colors {
  gap: 9px;
  padding: 6px;
}
.colors button,
.picker {
  width: 29px;
  height: 29px;
  min-height: 0;
  flex: none;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px #0002;
}
.colors .automatic {
  width: auto;
  border-radius: 12px;
  padding-inline: 8px;
  font-size: 11px;
}
.picker:focus-within {
  outline: 2px solid #6740bf;
  outline-offset: 2px;
}
.picker {
  background: conic-gradient(red, orange, yellow, lime, cyan, blue, magenta, red);
  position: relative;
  overflow: hidden;
}
.picker span {
  position: absolute;
  inset: 5px;
  border-radius: 50%;
  border: 2px solid white;
}
.picker input {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}
.colors button[aria-pressed='true'] {
  outline: 2px solid #6740bf;
  outline-offset: 2px;
}
.skies button {
  font-size: 21px;
  padding-inline: 6px;
}
label.row {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  gap: 10px;
}
input[type='range'] {
  flex: 1;
  min-width: 0;
  height: 34px;
  accent-color: #6740bf;
}
output {
  width: 40px;
  text-align: right;
  color: #6740bf;
  font-variant-numeric: tabular-nums;
}
p {
  font-size: 12px;
  line-height: 1.6;
  color: #655e76;
}
.layer-list {
  border-top: 1px solid #ece8f3;
  padding-top: 6px;
  justify-content: space-between;
}
.layer-list .strip button {
  display: block;
  max-width: 125px;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0 12px;
  border-radius: 24px;
}
@media (max-width: 899px), (max-height: 550px) {
  .styling .main-row {
    display: none;
  }
  .styling .tabs button:first-child {
    font-weight: 700;
  }
  .editor {
    gap: 5px;
    padding-top: 0;
  }
  .fonts {
    flex-wrap: nowrap;
    scrollbar-width: none;
  }
  .fonts button {
    min-height: 39px;
  }
  p {
    display: none;
  }
  .tabs button {
    min-height: 34px;
  }
  textarea {
    height: 42px;
  }
}
@media (max-width: 355px) {
  .tabs button {
    font-size: 11px;
    gap: 3px;
  }
  .styles {
    gap: 3px;
  }
}
</style>
