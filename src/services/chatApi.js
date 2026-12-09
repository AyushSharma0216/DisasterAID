import { api } from './apiClient.js'

export const chatApi = {
  status: () => api.get('/chat/status'),
  safety: (message, history) => api.post('/chat/safety', { message, messages: history }),
}
