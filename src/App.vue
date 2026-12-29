<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import { useHead, useSeoMeta } from '@unhead/vue'
import { RouterView, useRoute } from 'vue-router'
import site from '@/data/site.json'
import AppPrompt from '@/components/AppPrompt.vue'
import ErrorBoundary from '@/components/ErrorBoundary.vue'

const AppNavbar = defineAsyncComponent(() => import('@/components/AppNavbar.vue'))
const BackToTop = defineAsyncComponent(() => import('@/components/BackToTop.vue'))
const route = useRoute()
const isCorePage = computed(() => route.name !== 'home' && !route.meta.pagePath)

const SITE_NAME = site.name
const SITE_URL = site.url
const DEFAULT_TITLE = site.name
const DEFAULT_DESCRIPTION = site.description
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
  ogImage: site.url + '/apple-touch-icon.png',
  ogImageAlt: 'CT · ' + site.name,
  twitterImage: site.url + '/apple-touch-icon.png',
  ogSiteName: SITE_NAME,
  twitterCard: 'summary',
  twitterTitle: title,
  twitterDescription: description,
})
</script>

<template>
  <AppPrompt />
  <AppNavbar v-if="isCorePage" />
  <RouterView v-slot="{ Component }">
    <ErrorBoundary>
      <component :is="Component" />
    </ErrorBoundary>
  </RouterView>
  <BackToTop v-if="isCorePage" />
</template>
