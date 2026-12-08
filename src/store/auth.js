import { create } from 'zustand'

const BASE = import.meta.env.VITE_API_URL || '/api'
const LS_KEY = 'dai.auth.v1'

function persist(state) {
  try { localStorage.setItem(LS_KEY, JSON.stringify({
    user: state.user, accessToken: state.accessToken,
  })) } catch {}
}
function load() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {} } catch { return {} }
}

const { user: lsUser = null, accessToken: lsToken = null } = load()

export const useAuth = create((set, get) => ({
  user: lsUser,
  accessToken: lsToken,
  status: 'idle',     // idle | loading | error
  error: null,
  initialised: false,

  isAuthed: () => !!get().accessToken && !!get().user,
  hasRole:  (role) => get().user?.role === role,

  async login({ email, password }) {
    set({ status: 'loading', error: null })
    try {
      const res = await fetch(BASE + '/auth/login', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'login_failed')
      const next = { user: body.user, accessToken: body.accessToken, status: 'idle', error: null }
      set(next); persist(next)
      return body.user
    } catch (e) {
      set({ status: 'error', error: e.message })
      throw e
    }
  },

  async register({ name, email, phoneNumber, password, region }) {
    set({ status: 'loading', error: null })
    try {
      const res = await fetch(BASE + '/auth/register', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phoneNumber, password, region }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'register_failed')
      const next = { user: body.user, accessToken: body.accessToken, status: 'idle', error: null }
      set(next); persist(next)
      return body.user
    } catch (e) {
      set({ status: 'error', error: e.message })
      throw e
    }
  },

  async refresh() {
    try {
      const res = await fetch(BASE + '/auth/refresh', {
        method: 'POST', credentials: 'include',
      })
      if (!res.ok) throw new Error('refresh_failed')
      const body = await res.json()
      const next = { user: body.user, accessToken: body.accessToken, status: 'idle', error: null }
      set(next); persist(next)
      return true
    } catch {
      const next = { user: null, accessToken: null }
      set(next); persist(next)
      return false
    }
  },

  async logout() {
    try {
      await fetch(BASE + '/auth/logout', { method: 'POST', credentials: 'include' })
    } catch {}
    const next = { user: null, accessToken: null }
    set(next); persist(next)
  },

  async bootstrap() {
    if (get().initialised) return
    set({ initialised: true })
    // If we have a cached token, try /me first; if 401, try refresh.
    const token = get().accessToken
    if (token) {
      try {
        const r = await fetch(BASE + '/auth/me', {
          headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
        })
        if (r.ok) {
          const b = await r.json()
          const next = { user: b.user }
          set(next); persist({ ...get(), ...next })
          return
        }
      } catch {}
    }
    // Otherwise try to refresh from the httpOnly cookie.
    await get().refresh()
  },
}))

export const roleHome = (role) => {
  switch (role) {
    case 'authority': return '/command'
    case 'admin':     return '/admin'
    case 'citizen':
    default:          return '/app'
  }
}
