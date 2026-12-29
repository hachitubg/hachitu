<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { question, answer } from '@/composables/usePrompt'
const dialog = ref<HTMLDialogElement>()
const value = ref('')
const route = useRoute()
watch(
  () => route.path,
  () => answer(),
)
watch(
  question,
  (q) => {
    if (q) {
      value.value = ''
      dialog.value?.showModal()
    } else dialog.value?.close()
  },
  { flush: 'post' },
)
</script>
<template>
  <dialog ref="dialog" aria-labelledby="prompt-message" @cancel.prevent="answer()">
    <form v-if="question" @submit.prevent="answer(value.trim())">
      <p id="prompt-message">{{ question.message }}</p>
      <input
        v-if="question.kind === 'name'"
        v-model="value"
        maxlength="64"
        required
        :aria-label="question.message"
        autofocus
      />
      <div>
        <button v-if="question.kind !== 'notice'" type="button" @click="answer()">Hủy</button>
        <button :disabled="question.kind === 'name' && !value.trim()" class="accept">
          {{
            question.kind === 'notice' ? 'Đã hiểu' : question.kind === 'name' ? 'Lưu' : 'Xác nhận'
          }}
        </button>
      </div>
    </form>
  </dialog>
</template>
<style scoped>
dialog {
  margin: auto;
  width: min(90vw, 380px);
  max-height: 80dvh;
  padding: 22px;
  border-radius: 22px;
  background: white;
  color: #281d3f;
  box-shadow: 0 16px 52px #19084242;
}
dialog::backdrop {
  background: #180f306b;
  backdrop-filter: blur(4px);
}
p {
  font-weight: 600;
  line-height: 1.55;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
input {
  margin-top: 12px;
  width: 100%;
  padding: 10px;
  border: 1px solid #c9b5ee;
  border-radius: 10px;
  font-size: 16px;
}
div {
  display: flex;
  gap: 12px;
  margin-top: 18px;
}
button {
  flex: 1;
  border-radius: 12px;
  background: #f2ecfd;
  min-height: 46px;
  font-weight: 650;
  color: #573790;
}
.accept {
  color: white;
  background: #6440b5;
}
.accept:disabled {
  opacity: 0.45;
}
</style>
