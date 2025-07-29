import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { createStore } from 'vuex'
import App from './App.vue'
import NakdanPro from './views/NakdanPro.vue'
import NakdanSimple from './views/NakdanSimple.vue'
import store from './store'
import './assets/main.css'

// Determine which version to show based on build mode
const isSimple = import.meta.env.VITE_APP_MODE === 'simple'

// Create router
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { 
      path: '/',
      component: isSimple ? NakdanSimple : NakdanPro,
      name: isSimple ? 'simple' : 'pro',
      meta: { title: isSimple ? 'Simple' : 'Pro' }
    },
    // Redirect any unmatched routes to the appropriate version
    { 
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
})

// Set document title based on route
router.beforeEach((to, from, next) => {
  document.title = `Dicta Nakdan ${to.meta?.title || 'Pro'}`
  next()
})

const app = createApp(App, {
  version: isSimple ? 'Simple' : 'Pro'
})

// Use plugins
app.use(store)
app.use(router)

app.mount('#app')
