import { createStore } from 'vuex'
import api, { AUTH_KEY, readAuth } from './api'

export default createStore({
  state: {
    user: readAuth().user || null
  },
  getters: {
    isLoggedIn: (state) => Boolean(state.user),
    role: (state) => (state.user ? state.user.role : null),
    homePath: (state) => (state.user ? `/${state.user.role}` : '/login')
  },
  mutations: {
    setAuth(state, { token, user }) {
      localStorage.setItem(AUTH_KEY, JSON.stringify({ token, user }))
      state.user = user
    },
    clearAuth(state) {
      localStorage.removeItem(AUTH_KEY)
      state.user = null
    }
  },
  actions: {
    async login({ commit }, form) {
      const { data } = await api.post('/login', form)
      commit('setAuth', data)
    },
    async register({ commit }, form) {
      const { data } = await api.post('/register', form)
      commit('setAuth', data)
    },
    async logout({ commit }) {
      try {
        await api.post('/logout')
      } catch (error) {
        // The user is logged out here even if the server cannot be reached.
      }
      commit('clearAuth')
    }
  }
})