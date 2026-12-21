import { computed } from 'vue'
import { createSharedComposable, usePreferredReducedMotion, useStorage } from '@vueuse/core'

// Keep CSS, canvas and game timelines on the same preference across routes.
export const useMotion = createSharedComposable(() => {
  const preference = usePreferredReducedMotion()
  const systemReduced = computed(() => preference.value === 'reduce')
  const enabled = useStorage('hachitu.motion.override', false)
  const reduced = computed(() => systemReduced.value && !enabled.value)
  return { systemReduced, enabled, reduced }
})
