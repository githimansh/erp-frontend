import axios from 'axios'

const configured = import.meta.env.VITE_API_BASE_URL?.trim()
const baseURL = (configured || (import.meta.env.DEV ? 'http://localhost:8080/api/v1.0' : '')).replace(/\/+$/, '')
if (!baseURL) throw new Error('Set VITE_API_BASE_URL before building')
const api = axios.create({ baseURL })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token && config.url !== '/login') config.headers.Authorization = 'Bearer ' + token
  return config
})

api.interceptors.response.use(response => response, error => {
  const token = localStorage.getItem('token')
  if (error.response?.status === 401 && token &&
      error.config?.headers?.Authorization === 'Bearer ' + token) {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    window.location.replace('/login')
  }
  return Promise.reject(error)
})

export default api
