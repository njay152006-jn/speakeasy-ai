import axios from 'axios'

const apiOrigin = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const api = axios.create({
  // In production the backend is hosted separately from Vercel. Keep the
  // same-origin default for local Vite development and allow an explicit URL.
  baseURL: `${apiOrigin}/api`,
  timeout: 15000,
})

// Upload URLs are returned as /uploads/... by the API. Resolve them against
// Render in production while preserving same-origin local proxy behavior.
export const assetUrl = (path) => (path?.startsWith('/uploads/') ? `${apiOrigin}${path}` : path)

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('speakease_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api
