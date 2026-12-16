<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { tu } from './yard/hero'
import { pixels } from './yard/pixels'
const props = defineProps<{ art: 'portrait' | 'room' | 'dusk' }>()
const surface = ref<HTMLCanvasElement>()
onMounted(() => {
  const canvas = surface.value,
    c = canvas?.getContext('2d')
  if (!canvas || !c) return
  if (props.art === 'portrait') {
    canvas.width = 40
    canvas.height = 40
    c.fillStyle = '#5e387a'
    c.fillRect(0, 0, 40, 40)
    c.translate(20, 64)
    tu(pixels(c), 1, false)
    return
  }
  const source = new Image()
  source.onload = () => {
    canvas.width = props.art === 'room' ? 128 : 192
    canvas.height = Math.round((canvas.width * source.height) / source.width)
    c.drawImage(source, 0, 0, canvas.width, canvas.height)
  }
  source.src = '/world/' + props.art + '.webp'
})
</script>
<template><canvas ref="surface" aria-hidden="true" /></template>
<style scoped>
canvas {
  image-rendering: pixelated;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
