import { verifyAccess } from '../services/token.js'
import User from '../models/User.js'

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'unauthenticated' })
  try {
    const payload = verifyAccess(token)
    const user = await User.findById(payload.sub)
    if (!user) return res.status(401).json({ error: 'unauthenticated' })
    if (user.status === 'suspended') return res.status(403).json({ error: 'account_blocked', reason: user.suspensionReason || '' })
    req.user = user
    next()
  } catch {
    return res.status(401).json({ error: 'unauthenticated' })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'unauthenticated' })
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'forbidden' })
    next()
  }
}
