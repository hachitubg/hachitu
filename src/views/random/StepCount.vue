<script setup lang="ts">
const value = defineModel<number>({ required: true })
defineProps<{ label: string; max: number; min?: number }>()
</script>
<template>
  <div class="line">
    <strong>{{ label }}</strong>
    <div class="step">
      <button :aria-label="'Giảm ' + label" :disabled="value <= (min ?? 1)" @click="value--">
        −</button
      ><output>{{ value }}</output
      ><button :aria-label="'Tăng ' + label" :disabled="value >= max" @click="value++">+</button>
    </div>
  </div>
</template>
