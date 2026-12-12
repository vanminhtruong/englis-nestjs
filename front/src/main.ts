import './assets/main.css'
import './styles/scrollbar.css'
import './styles/scroll-reveal.css'
import './styles/modal-motion.css'
import './styles/hud-seasonal.css'
import { vScrollReveal } from './directives/scrollReveal'
import 'flag-icons/css/flag-icons.min.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import i18n from './i18n'
import { ensureBackendOrigin, startBackendRefresh } from './utils/backendRuntime'

const app = createApp(App)
const pinia = createPinia()

app.directive('scroll-reveal', vScrollReveal)
app.use(pinia)
app.use(router)
app.use(i18n)

// Resolve the production route before the first API or asset request.
startBackendRefresh()
void ensureBackendOrigin().catch(() => {}).finally(() => app.mount('#app'))
