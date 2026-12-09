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
  bannedNotice: null, // {reason, by, at} after forced logout — shown on /auth/login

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
      if (!res.ok) {
        const err = new Error(body.error || 'login_failed')
        err.body = body
        throw err
      }
      const next = { user: body.user, accessToken: body.accessToken, status: 'idle', error: null }
      set(next); persist(next)
      return body.user
    } catch (e) {
      set({ status: 'error', error: e.message })
      throw e
    }
  },

  // Called when the server tells us the account has been banned. Clears all
  // local state so the ban takes effect immediately without a page reload.
  forceLogout({ reason = '', by = '' } = {}) {
    const next = { user: null, accessToken: null, status: 'idle', error: null, bannedNotice: { reason, by, at: new Date().toISOString() } }
    set(next); persist({ user: null, accessToken: null })
  },

  clearBanNotice() { set({ bannedNotice: null }) },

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

  async updateProfile(patch) {
    const token = get().accessToken
    const res = await fetch(BASE + '/auth/me', {
      method: 'PATCH', credentials: 'include',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(patch),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(body.error || 'update_failed')
    const next = { user: body.user }
    set(next); persist({ ...get(), ...next })
    return body.user
  },

  async changePassword({ currentPassword, newPassword }) {
    const token = get().accessToken
    const res = await fetch(BASE + '/auth/change-password', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ currentPassword, newPassword }),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(body.error || 'change_failed')
    return true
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
