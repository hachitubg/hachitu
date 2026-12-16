<script setup lang="ts">
import { likeness } from './yard/likeness'
import { ref, onMounted } from 'vue'
const props = defineProps<{ art: 'portrait' | 'room' | 'dusk' }>()
const surface = ref<HTMLCanvasElement>()
onMounted(() => {
  const canvas = surface.value,
    c = canvas?.getContext('2d')
  if (!canvas || !c) return
  const source = new Image()
  source.onload = () => {
    if (props.art === 'portrait') {
      canvas.width = canvas.height = 144
      c.fillStyle = '#5e387a'
      c.fillRect(0, 0, 144, 144)
      c.drawImage(likeness(source), 1208, 5, 212, 212, 0, 0, 144, 144)
      return
    }
    canvas.width = props.art === 'room' ? 128 : 192
    canvas.height = Math.round((canvas.width * source.height) / source.width)
    c.drawImage(source, 0, 0, canvas.width, canvas.height)
  }
  source.src = '/world/' + (props.art === 'portrait' ? 'actors' : props.art) + '.webp'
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
