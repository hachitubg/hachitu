<script setup lang="ts">
import { ref } from 'vue'
const props = defineProps<{ title: string; names: string[] }>()
const note = ref('')
function paint() {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 330 + props.names.length * 106
  const g = canvas.getContext('2d')
  if (!g) throw Error()
  const bg = g.createLinearGradient(0, 0, 960, canvas.height)
  bg.addColorStop(0, '#322252')
  bg.addColorStop(1, '#7740b0')
  g.fillStyle = bg
  g.fillRect(0, 0, 960, canvas.height)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = ['#ffb548', '#78dce3', '#e58dbb', '#8966cd'][i % 4]!
    const x = (i * 61) % 954,
      y = (i * 43) % 196
    if (x < 80 || x > 810 || y < 40) g.fillRect(x, y, 12, 12)
  }
  g.textAlign = 'center'
  g.fillStyle = '#f7c758'
  g.font = 'bold 32px sans-serif'
  g.fillText('H A C H I T U   /   R A N D O M', 480, 95)
  g.fillStyle = 'white'
  g.font = 'bold 58px sans-serif'
  g.fillText(props.title, 480, 176)
  props.names.forEach((name, i) => {
    const y = 220 + 106 * i
    g.fillStyle = i === 0 ? '#ffe193' : '#fbf7ff'
    g.beginPath()
    g.roundRect(60, y, 840, 92, 20)
    g.fill()
    g.fillStyle = '#472872'
    g.font = 'bold 36px sans-serif'
    g.fillText(String(i + 1), 118, y + 59)
    g.textAlign = 'left'
    g.fillText(name, 182, y + 59, 678)
    g.textAlign = 'center'
  })
  g.fillStyle = 'white'
  g.font = '28px sans-serif'
  g.fillText('hachitu.io.vn/random', 480, canvas.height - 50)
  return canvas
}
async function share() {
  note.value = ''
  try {
    const canvas = paint()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw Error()
    const file = new File([blob], 'HACHITU-Random.png', { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: props.title })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    note.value = 'Đã yêu cầu tải ảnh PNG.'
  } catch {
    note.value = 'Chưa tạo được ảnh. Bạn thử lại nhé.'
  }
}
</script>
<template>
  <button class="share-result" @click="share">Chia sẻ ảnh kết quả</button
  ><small role="status" v-if="note">{{ note }}</small>
</template>
<style scoped>
.share-result {
  margin-block: 8px;
  width: 100%;
  color: #57319e;
}
</style>
