import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createHead } from '@unhead/vue/client'

import { finishSplash, failSplash } from './utils/splash'
import App from './App.vue'
import router from './router'

// Let the inline splash paint while the application stylesheet is in flight.
const styles = import('./assets/main.css')
const app = createApp(App)

app.config.errorHandler = (err, _instance, info) => {
  console.error(`[Vue Error] ${info}:`, err)
}

app.use(createPinia())
app.use(createHead())
app.use(router)

Promise.all([router.isReady(), styles])
  .then(() => {
    app.mount('#app')
    if (router.currentRoute.value.name !== 'home') finishSplash()
  })
  .catch(failSplash)
