import { api } from './apiClient.js'
import { useAuth } from '../store/auth.js'

export const reportsApi = {
  create: (payload) => api.post('/reports', payload),
  mine:   () => api.get('/reports/mine'),
  byRef:  (ref) => api.get(`/reports/${encodeURIComponent(ref)}`),
  nearby: ({ lng, lat, radiusKm = 10 }) =>
    api.get(`/reports/nearby?lng=${lng}&lat=${lat}&radiusKm=${radiusKm}`),

  async upload(files) {
    const fd = new FormData()
    files.forEach(f => fd.append('files', f))
    const token = useAuth.getState().accessToken
    const res = await fetch((import.meta.env.VITE_API_URL || '/api') + '/uploads', {
      method: 'POST', credentials: 'include', body: fd,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      const b = await res.json().catch(() => ({}))
      throw new Error(b.error || res.statusText)
    }
    return res.json()
  }
}
