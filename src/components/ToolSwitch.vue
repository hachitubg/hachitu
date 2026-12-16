<script setup lang="ts">
const checked = defineModel<boolean>({ required: true })
</script>
<template>
  <label class="setting">
    <span class="copy"><slot /></span>
    <input type="checkbox" role="switch" v-model="checked" />
  </label>
</template>
<style scoped>
.setting {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 48px;
  cursor: pointer;
  justify-content: space-between;
}
.copy {
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
}
.copy :slotted(small) {
  display: block;
  color: var(--color-text-dim);
  font-size: 13px;
  line-height: 1.55;
  margin-top: 4px;
  font-weight: 400;
}
.setting input {
  appearance: none;
  border: 0;
  flex: none;
  width: 48px;
  height: 28px;
  padding: 3px;
  border-radius: 20px;
  background: #827b93;
}
input::before {
  content: '';
  display: block;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 1px 3px #25154652;
}
input:checked {
  background: var(--color-accent-coral);
}
input:checked::before {
  transform: translateX(20px);
}
@media (prefers-reduced-motion: no-preference) {
  input::before {
    transition: transform 0.15s;
  }
}
</style>
