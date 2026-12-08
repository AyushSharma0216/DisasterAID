// Shared Socket.IO client. Reconnects automatically when the auth token
// updates (sign in / refresh / sign out).
import { io } from 'socket.io-client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { useAuth } from '../store/auth.js'

const BASE = import.meta.env.VITE_API_URL || ''  // default same-origin → Vite proxy
let socket = null
let currentToken = null
const listeners = new Set()
function notify() { listeners.forEach(fn => fn()) }

function ensureSocket(token) {
  if (!token) {
    if (socket) { socket.disconnect(); socket = null; currentToken = null; notify() }
    return null
  }
  if (socket && currentToken === token) return socket
  if (socket) { socket.disconnect(); socket = null }
  currentToken = token
  socket = io(BASE || window.location.origin, {
    path: '/ws',
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 800,
    reconnectionDelayMax: 5000,
  })
  socket.on('connect',    notify)
  socket.on('disconnect', notify)
  socket.on('connect_error', notify)
  return socket
}

export function getSocket() { return socket }

/** Hook that returns the live socket (reconnects when token changes). */
export function useSocket() {
  const token = useAuth(s => s.accessToken)
  const [s, setS] = useState(() => ensureSocket(token))
  useEffect(() => { setS(ensureSocket(token)) }, [token])
  return s
}

/** Hook: bool, true when the socket is currently connected. */
export function useSocketStatus() {
  const subscribe = (cb) => { listeners.add(cb); return () => listeners.delete(cb) }
  const getSnapshot = () => !!(socket && socket.connected)
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

/** Hook: subscribe to an event from the socket. */
export function useSocketEvent(event, handler, deps = []) {
  const s = useSocket()
  useEffect(() => {
    if (!s || !event) return
    s.on(event, handler)
    return () => s.off(event, handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, event, ...deps])
}
