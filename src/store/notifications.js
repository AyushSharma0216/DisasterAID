// Persistent notification history for the citizen bell. Keeps the last 50
// entries per user in localStorage so the inbox survives reloads.
import { create } from 'zustand'

const LS_KEY = 'dai.notifs.v1'
const MAX    = 50

function load() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {} } catch { return {} }
}
function persist(state) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)) } catch {}
}

export const useNotifications = create((set, get) => ({
  // { [userId]: { items: [{id, kind, title, body, ref, at, read}], unread: n } }
  byUser: load(),

  add(userId, item) {
    if (!userId) return
    const now = { ...(get().byUser) }
    const bucket = now[userId] || { items: [], unread: 0 }
    const entry = {
      id:    item.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind:  item.kind || 'info',          // info | warning | banned | restored | status
      title: item.title,
      body:  item.body || '',
      ref:   item.ref || null,              // EMR-… so we can deep-link
      at:    item.at || new Date().toISOString(),
      read:  false,
      ...item,
    }
    const items = [entry, ...bucket.items].slice(0, MAX)
    now[userId] = { items, unread: items.filter(i => !i.read).length }
    set({ byUser: now })
    persist(now)
  },

  markAllRead(userId) {
    if (!userId) return
    const now = { ...(get().byUser) }
    const bucket = now[userId]
    if (!bucket) return
    now[userId] = { items: bucket.items.map(i => ({ ...i, read: true })), unread: 0 }
    set({ byUser: now })
    persist(now)
  },

  clear(userId) {
    if (!userId) return
    const now = { ...(get().byUser) }
    delete now[userId]
    set({ byUser: now })
    persist(now)
  },

  list(userId) { return get().byUser[userId]?.items || [] },
  unread(userId) { return get().byUser[userId]?.unread || 0 },
}))
