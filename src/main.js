import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'
import api from './api'

// Theme styles. Keep this order.
import './assets/theme/fonts/boxicons.css'
import './assets/theme/css/core.css'
import './assets/theme/css/theme-default.css'
import './assets/theme/css/demo.css'
import './assets/theme/css/page-auth.css'
import './assets/custom.css'

// Needed for the dropdown menu.
import 'bootstrap'

// If the token is no longer valid, go back to the login page.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401 && store.getters.isLoggedIn) {
      store.commit('clearAuth')
      router.push('/login')
    }
    return Promise.reject(error)
  }
)

createApp(App).use(store).use(router).mount('#app')