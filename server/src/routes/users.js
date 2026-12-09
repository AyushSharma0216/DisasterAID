// Authority-moderation endpoints. Lets dispatchers list citizens, issue
// warnings (3 → auto-ban), ban manually, and unban (fresh slate).
import { Router } from 'express'
import { z } from 'zod'
import mongoose from 'mongoose'
import User from '../models/User.js'
import EmergencyReport from '../models/EmergencyReport.js'
import { validate } from '../middleware/validate.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { requireDb } from '../config/db.js'
import {
  emitAccountWarning, emitAccountBanned, emitAccountRestored,
} from '../sockets/index.js'

const router = Router()
router.use(requireAuth, requireRole('authority', 'admin'), requireDb)

const WARNING_LIMIT = 3

// Guard — reject malformed ids before Mongoose explodes.
function validId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'invalid_id' })
  next()
}

// Wrap every async handler so rejected promises don't crash the server.
const ah = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// GET /api/users?role=citizen&q=&status=
router.get('/', ah(async (req, res) => {
  const { role, status, q } = req.query
  const filter = {}
  if (role) filter.role = role
  if (status) filter.status = status
  if (q) {
    const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ name: rx }, { email: rx }]
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100).lean()
  // Attach report count so moderators can see who's active.
  const ids = users.map(u => u._id)
  const counts = await EmergencyReport.aggregate([
    { $match: { reporterId: { $in: ids } } },
    { $group: { _id: '$reporterId', total: { $sum: 1 },
                rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } } } },
  ])
  const byId = {}
  for (const c of counts) byId[String(c._id)] = c
  res.json({
    users: users.map(u => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      phoneNumber: u.phoneNumber || '',
      role: u.role,
      region: u.region || '',
      status: u.status,
      warningCount: (u.warnings || []).length,
      warnings: (u.warnings || []).map(w => ({ reason: w.reason, by: w.byName || 'Authority', at: w.at })),
      suspensionReason: u.suspensionReason || '',
      suspendedAt: u.suspendedAt || null,
      reportsTotal:    byId[String(u._id)]?.total    || 0,
      reportsRejected: byId[String(u._id)]?.rejected || 0,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt,
    })),
    warningLimit: WARNING_LIMIT,
  })
}))

// GET /api/users/:id — full detail for the moderation drawer
router.get('/:id', validId, ah(async (req, res) => {
  const u = await User.findById(req.params.id).lean()
  if (!u) return res.status(404).json({ error: 'not_found' })
  const reports = await EmergencyReport.find({ reporterId: u._id })
    .sort({ createdAt: -1 }).limit(50)
    .select('ref category status address submittedVia createdAt aiAnalysis.severity').lean()
  const counts = await EmergencyReport.aggregate([
    { $match: { reporterId: u._id } },
    { $group: {
      _id: null,
      total:    { $sum: 1 },
      rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
      verified: { $sum: { $cond: [{ $in: ['$status', ['verified','assigned','in_progress','resolved']] }, 1, 0] } },
      sos:      { $sum: { $cond: [{ $eq: ['$submittedVia', 'sos'] }, 1, 0] } },
    } },
  ])
  res.json({
    user: {
      id: String(u._id),
      name: u.name, email: u.email, phoneNumber: u.phoneNumber || '',
      role: u.role, region: u.region || '', status: u.status,
      warnings: (u.warnings || []).map(w => ({ reason: w.reason, by: w.byName, at: w.at })),
      warningCount: (u.warnings || []).length,
      suspensionReason: u.suspensionReason || '',
      suspendedAt: u.suspendedAt || null,
      createdAt: u.createdAt, lastLoginAt: u.lastLoginAt,
    },
    reports,
    stats: counts[0] || { total: 0, rejected: 0, verified: 0, sos: 0 },
    warningLimit: WARNING_LIMIT,
  })
}))

const warnSchema = z.object({
  reason:     z.string().min(3).max(240).trim(),
  relatedRef: z.string().max(40).optional(), // EMR-YYYY-NNNNNN when issued from an incident
})

// POST /api/users/:id/warn
router.post('/:id/warn', validId, validate(warnSchema), ah(async (req, res) => {
  const target = await User.findById(req.params.id)
  if (!target) return res.status(404).json({ error: 'not_found' })
  if (String(target._id) === String(req.user._id)) return res.status(400).json({ error: 'cannot_moderate_self' })
  if (target.role !== 'citizen') return res.status(400).json({ error: 'only_citizens_can_be_warned' })
  if (target.status === 'suspended') return res.status(400).json({ error: 'already_suspended' })

  const prefix = req.body.relatedRef ? `[${req.body.relatedRef}] ` : ''
  target.warnings.push({
    reason:   prefix + req.body.reason,
    byUserId: req.user._id,
    byName:   req.user.name,
    at:       new Date(),
  })
  let autoBanned = false
  if (target.warnings.length >= WARNING_LIMIT) {
    target.status = 'suspended'
    target.suspensionReason = `Auto-banned after ${WARNING_LIMIT} warnings. Last reason: ${prefix}${req.body.reason}`
    target.suspendedAt = new Date()
    autoBanned = true
  }
  await target.save()

  if (autoBanned) {
    emitAccountBanned(target._id, {
      reason: target.suspensionReason,
      at: target.suspendedAt,
      by: req.user.name,
      relatedRef: req.body.relatedRef || null,
    })
  } else {
    emitAccountWarning(target._id, {
      reason: req.body.reason,
      by: req.user.name,
      at: new Date(),
      count: target.warnings.length,
      limit: WARNING_LIMIT,
      relatedRef: req.body.relatedRef || null,
    })
  }
  res.json({
    user: target.toPublic(),
    autoBanned,
    warningCount: target.warnings.length,
    warningLimit: WARNING_LIMIT,
  })
}))

const banSchema = z.object({
  reason:     z.string().min(3).max(240).trim(),
  relatedRef: z.string().max(40).optional(),
})

// POST /api/users/:id/ban
router.post('/:id/ban', validId, validate(banSchema), ah(async (req, res) => {
  const target = await User.findById(req.params.id)
  if (!target) return res.status(404).json({ error: 'not_found' })
  if (String(target._id) === String(req.user._id)) return res.status(400).json({ error: 'cannot_moderate_self' })
  if (target.role !== 'citizen') return res.status(400).json({ error: 'only_citizens_can_be_banned' })

  const prefix = req.body.relatedRef ? `[${req.body.relatedRef}] ` : ''
  target.status = 'suspended'
  target.suspensionReason = prefix + req.body.reason
  target.suspendedAt = new Date()
  await target.save()

  emitAccountBanned(target._id, {
    reason: target.suspensionReason,
    at: target.suspendedAt,
    by: req.user.name,
    relatedRef: req.body.relatedRef || null,
  })
  res.json({ user: target.toPublic() })
}))

// POST /api/users/:id/unban — clears warnings for a fresh slate
router.post('/:id/unban', validId, ah(async (req, res) => {
  const target = await User.findById(req.params.id)
  if (!target) return res.status(404).json({ error: 'not_found' })

  target.status = 'active'
  target.suspensionReason = ''
  target.suspendedAt = null
  target.warnings = []
  await target.save()

  emitAccountRestored(target._id, { by: req.user.name, at: new Date() })
  res.json({ user: target.toPublic() })
}))

export default router
