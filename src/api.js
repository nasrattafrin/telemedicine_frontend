import axios from 'axios'

export const AUTH_KEY = 'telemedicine_auth'

export function readAuth() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY)) || {}
  } catch (error) {
    return {}
  }
}

const api = axios.create({
  baseURL: process.env.VUE_APP_API_URL,
  headers: { Accept: 'application/json' }
})

// Send the login token with every request.
api.interceptors.request.use((config) => {
  const { token } = readAuth()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Turns a Laravel error into { message, fields } for the forms.
export function readError(error) {
  if (!error.response) {
    return { message: 'Cannot reach the server. Is Laravel running?', fields: {} }
  }
  const { status, data } = error.response
  if (status === 422) return { message: '', fields: data.errors || {} }
  if (status === 429) return { message: 'Too many attempts. Wait a minute and try again.', fields: {} }
  if ([403, 409].includes(status)) return { message: data.message || 'You cannot do this.', fields: {} }
  return { message: 'Something went wrong. Please try again.', fields: {} }
}

export default api