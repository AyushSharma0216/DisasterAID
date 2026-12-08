import { api } from './apiClient.js'

export const incidentsApi = {
  list:    (params = {}) => {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v != null && v !== '' && v !== 'all') qs.set(k, v)
    return api.get(`/incidents${qs.toString() ? '?' + qs : ''}`)
  },
  queue:   (limit = 20)  => api.get(`/incidents/queue?limit=${limit}`),
  byRef:   (ref)          => api.get(`/incidents/${encodeURIComponent(ref)}`),

  verify:   (ref)                => api.patch(`/incidents/${ref}/verify`),
  reject:   (ref, reason)        => api.patch(`/incidents/${ref}/reject`, { reason }),
  severity: (ref, severity, r='')=> api.patch(`/incidents/${ref}/severity`, { severity, reason: r }),
  priority: (ref, score, r='')   => api.patch(`/incidents/${ref}/priority`, { priorityScore: score, reason: r }),
  assign:   (ref, team)          => api.patch(`/incidents/${ref}/assign`, { team }),
  status:   (ref, status, note='')=> api.patch(`/incidents/${ref}/status`, { status, note }),
}

export const analyticsApi = {
  overview:       () => api.get('/analytics/overview'),
  byType:         () => api.get('/analytics/by-type'),
  bySeverity:     () => api.get('/analytics/by-severity'),
  trend:          (days = 14) => api.get(`/analytics/trend?days=${days}`),
  responseTimes:  (days = 14) => api.get(`/analytics/response-times?days=${days}`),
}
