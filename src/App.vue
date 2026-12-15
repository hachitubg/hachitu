<script setup lang="ts">
import { computed } from 'vue'
import { useHead, useSeoMeta } from '@unhead/vue'
import { RouterView, useRoute } from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'
import BackToTop from '@/components/BackToTop.vue'
import ErrorBoundary from '@/components/ErrorBoundary.vue'

const route = useRoute()
const isCorePage = computed(() => route.name !== 'home' && !route.meta.pagePath)

const SITE_NAME = 'HACHITU'
const SITE_URL = 'https://hachitu.io.vn'
const DEFAULT_TITLE = `${SITE_NAME} - Thế giới pixel của Tú và CT`
const DEFAULT_DESCRIPTION =
  'Ghé thăm nhà của Tú và CT, chơi Ma Sói, khám phá ứng dụng và các dự án cá nhân.'

const title = computed(() => route.meta.title || DEFAULT_TITLE)
const description = computed(() => route.meta.description || DEFAULT_DESCRIPTION)
const canonicalUrl = computed(() => `${SITE_URL}${route.path}`)

useHead({
  title,
  link: [{ rel: 'canonical', href: canonicalUrl }],
})

useSeoMeta({
  description,
  author: computed(() => route.meta.author as string | undefined),
  ogTitle: title,
  ogDescription: description,
  ogUrl: canonicalUrl,
  ogType: 'website',
  ogSiteName: SITE_NAME,
  twitterCard: 'summary',
  twitterTitle: title,
  twitterDescription: description,
})
</script>

<template>
  <AppNavbar v-if="isCorePage" />
  <RouterView v-slot="{ Component }">
    <ErrorBoundary>
      <component :is="Component" />
    </ErrorBoundary>
  </RouterView>
  <BackToTop v-if="isCorePage" />
</template>
