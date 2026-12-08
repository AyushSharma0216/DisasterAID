// Thin fetch wrapper. Reads/updates the auth store for the access token and
// one-shot refresh on 401.

import { useAuth } from '../store/auth.js'

const BASE = import.meta.env.VITE_API_URL || '/api'

async function request(path, opts = {}, _retry = false) {
  const token = useAuth.getState().accessToken
  const headers = {
    ...(opts.body && !(opts.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(opts.headers || {}),
  }
  const res = await fetch(BASE + path, { credentials: 'include', ...opts, headers })

  if (res.status === 401 && !_retry && !path.startsWith('/auth/')) {
    // try a silent refresh once
    const refreshed = await useAuth.getState().refresh()
    if (refreshed) return request(path, opts, true)
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const err = new Error(body?.error || res.statusText)
    err.status = res.status
    err.body = body
    throw err
  }
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

export const api = {
  get:   (p)        => request(p),
  post:  (p, body)  => request(p, { method: 'POST',  body: JSON.stringify(body) }),
  patch: (p, body)  => request(p, { method: 'PATCH', body: JSON.stringify(body) }),
  del:   (p)        => request(p, { method: 'DELETE' }),
  raw:   request,
}

export async function ping() {
  try {
    const r = await fetch(BASE + '/health', { credentials: 'include' })
    return r.ok && (await r.json()).ok === true
  } catch { return false }
}
