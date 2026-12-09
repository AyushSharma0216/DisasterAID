// Socket.IO server with JWT handshake. Rooms:
//   role:authority         — every authority + admin
//   citizen:{userId}       — a specific citizen (their reports only)
//   incident:{ref}         — anyone inspecting a given incident
//
// The broadcaster is exposed via `emit*` functions so routes can push events
// without knowing anything about Socket.IO.

import { Server as IOServer } from 'socket.io'
import { verifyAccess } from '../services/token.js'
import { env } from '../config/env.js'
import User from '../models/User.js'

let io = null

export function initSockets(httpServer) {
  io = new IOServer(httpServer, {
    cors: { origin: env.CLIENT_ORIGIN, credentials: true },
    path: '/ws',
  })

  // JWT middleware on the handshake. Token sent via `auth` payload from the client.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake?.auth?.token
      if (!token) return next(new Error('unauthenticated'))
      const payload = verifyAccess(token)
      const user = await User.findById(payload.sub).lean()
      if (!user || user.status !== 'active') return next(new Error('unauthenticated'))
      socket.data.user = { id: String(user._id), role: user.role, name: user.name }
      next()
    } catch {
      next(new Error('unauthenticated'))
    }
  })

  io.on('connection', (socket) => {
    const { id, role } = socket.data.user

    if (role === 'authority' || role === 'admin') socket.join('role:authority')
    socket.join(`citizen:${id}`) // citizens get their own room

    // Clients can subscribe/unsubscribe to a specific incident's updates.
    socket.on('incident:watch',   (ref) => ref && socket.join(`incident:${ref}`))
    socket.on('incident:unwatch', (ref) => ref && socket.leave(`incident:${ref}`))

    socket.emit('hello', { userId: id, role, serverTime: new Date().toISOString() })
  })

  return io
}

export function getIO() { return io }

function to(...rooms) {
  const i = getIO()
  if (!i) return null
  return i.to(rooms.filter(Boolean))
}

/** Fired when a citizen submits a new report. */
export function emitIncidentCreated(incident) {
  const room = to('role:authority', `citizen:${String(incident.reporterId)}`, `incident:${incident.ref}`)
  room?.emit('incident:created', slim(incident))
}

/** Fired on any mutation (verify / reject / override / assign / status). */
export function emitIncidentUpdated(incident, meta = {}) {
  const room = to('role:authority', `citizen:${String(incident.reporterId)}`, `incident:${incident.ref}`)
  room?.emit('incident:updated', { incident: slim(incident), meta })
}

/** Fired when an authority issues a warning to a user. */
export function emitAccountWarning(userId, payload) {
  to(`citizen:${String(userId)}`)?.emit('account:warning', payload)
}

/** Fired when a user is banned. The client auto-logs out. */
export function emitAccountBanned(userId, payload) {
  const i = getIO()
  if (!i) return
  const room = `citizen:${String(userId)}`
  i.to(room).emit('account:banned', payload)
  // Kick every live socket in that room so the ban takes effect immediately.
  i.in(room).disconnectSockets(true)
}

/** Fired when a user is unbanned (lets them know they can sign in again). */
export function emitAccountRestored(userId, payload) {
  to(`citizen:${String(userId)}`)?.emit('account:restored', payload)
}

// Keep payloads small — the client refetches detail when it needs full data.
function slim(d) {
  const o = d.toObject ? d.toObject() : d
  return {
    _id: o._id,
    ref: o.ref,
    category: o.category,
    status: o.status,
    address: o.address,
    assignedTeam: o.assignedTeam,
    location: o.location,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    reporterId: o.reporterId,
    submittedVia: o.submittedVia,
    aiAnalysis: o.aiAnalysis,
    statusHistory: (o.statusHistory || []).slice(-3),
  }
}
