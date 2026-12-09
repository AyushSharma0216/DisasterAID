// Authority-side routes over EmergencyReport (each report = one incident for
// the capstone; the AI service handles clustering separately).

import { Router } from 'express'
import { z } from 'zod'
import EmergencyReport, { CATEGORIES, SEVERITIES, STATUSES } from '../models/EmergencyReport.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { requireDb } from '../config/db.js'
import { validate } from '../middleware/validate.js'
import { emitIncidentUpdated } from '../sockets/index.js'

const router = Router()
router.use(requireAuth, requireRole('authority','admin'), requireDb)

// GET /api/incidents
router.get('/', async (req, res) => {
  const { category, severity, status, q, bbox, limit = 200 } = req.query
  const filter = {}
  if (category && category !== 'all') filter.category = category
  if (severity && severity !== 'all') filter['aiAnalysis.severity'] = severity
  if (status && status !== 'all')     filter.status = status
  if (q) {
    const re = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ ref: re }, { address: re }, { description: re }]
  }
  if (bbox) {
    const [minLng, minLat, maxLng, maxLat] = String(bbox).split(',').map(parseFloat)
    if ([minLng, minLat, maxLng, maxLat].every(Number.isFinite)) {
      filter.location = { $geoWithin: { $box: [[minLng, minLat], [maxLng, maxLat]] } }
    }
  }
  const incidents = await EmergencyReport.find(filter)
    .sort({ 'aiAnalysis.priorityScore': -1, createdAt: -1 })
    .limit(Math.min(500, Number(limit) || 200))
    .lean()
  res.json({ incidents })
})

// GET /api/incidents/my-actions — stats for authority profile
router.get('/my-actions', async (req, res) => {
  const uid = req.user._id
  const agg = await EmergencyReport.aggregate([
    { $unwind: '$statusHistory' },
    { $match: { 'statusHistory.byUserId': uid } },
    { $group: { _id: '$statusHistory.status', count: { $sum: 1 } } },
  ])
  const by = {}
  for (const r of agg) by[r._id] = r.count
  const recent = await EmergencyReport.find({ 'statusHistory.byUserId': uid })
    .sort({ updatedAt: -1 }).limit(10)
    .select('ref category status updatedAt').lean()
  res.json({
    actions: {
      verified:    by.verified    || 0,
      rejected:    by.rejected    || 0,
      assigned:    by.assigned    || 0,
      in_progress: by.in_progress || 0,
      resolved:    by.resolved    || 0,
    },
    recent,
  })
})

router.get('/queue', async (req, res) => {
  const limit = Math.min(50, Number(req.query.limit) || 20)
  const incidents = await EmergencyReport.find({ status: { $nin: ['resolved','rejected'] } })
    .sort({ 'aiAnalysis.priorityScore': -1, createdAt: -1 })
    .limit(limit).lean()
  res.json({ incidents })
})

router.get('/:ref', async (req, res) => {
  const r = await EmergencyReport.findOne({ ref: req.params.ref })
    .populate('reporterId', 'name email phoneNumber region status warnings createdAt lastLoginAt')
    .lean()
  if (!r) return res.status(404).json({ error: 'not_found' })
  // Flatten the populated reporter into a plain object so the UI can read it
  // without caring about mongoose populate shape.
  let reporter = null
  if (r.reporterId && typeof r.reporterId === 'object') {
    reporter = {
      id: String(r.reporterId._id),
      name: r.reporterId.name,
      email: r.reporterId.email,
      phoneNumber: r.reporterId.phoneNumber || '',
      region: r.reporterId.region || '',
      status: r.reporterId.status,
      warningCount: (r.reporterId.warnings || []).length,
      memberSince: r.reporterId.createdAt,
      lastLoginAt: r.reporterId.lastLoginAt,
    }
    r.reporterId = reporter.id  // keep legacy string id for existing clients
  }
  res.json({ incident: r, reporter })
})

router.patch('/:ref/verify', async (req, res) => {
  const inc = await EmergencyReport.findOneAndUpdate(
    { ref: req.params.ref },
    {
      status: 'verified',
      verifiedByUserId: req.user._id,
      verifiedAt: new Date(),
      $push: { statusHistory: { status: 'verified', at: new Date(), byUserId: req.user._id, note: `Verified by ${req.user.name}` } }
    },
    { new: true }
  )
  if (!inc) return res.status(404).json({ error: 'not_found' })
  emitIncidentUpdated(inc, { kind: 'verified' })
  res.json({ incident: inc })
})

router.patch('/:ref/reject', async (req, res) => {
  const note = (req.body?.reason || 'Rejected by authority').slice(0, 200)
  const now = new Date()
  const inc = await EmergencyReport.findOneAndUpdate(
    { ref: req.params.ref },
    { status: 'rejected', $push: { statusHistory: { status: 'rejected', at: now, byUserId: req.user._id, note } } },
    { new: true }
  )
  if (!inc) return res.status(404).json({ error: 'not_found' })
  emitIncidentUpdated(inc, { kind: 'rejected' })
  res.json({ incident: inc })
})

const sevSchema = z.object({ severity: z.enum(SEVERITIES), reason: z.string().max(200).optional().default('') })
router.patch('/:ref/severity', validate(sevSchema), async (req, res) => {
  const doc = await EmergencyReport.findOne({ ref: req.params.ref })
  if (!doc) return res.status(404).json({ error: 'not_found' })
  const old = doc.aiAnalysis?.severity
  doc.overrides = doc.overrides || {}
  doc.overrides.severity = { oldValue: old, newValue: req.body.severity, byUserId: req.user._id, at: new Date(), reason: req.body.reason }
  doc.aiAnalysis.severity = req.body.severity
  doc.statusHistory.push({ status: doc.status, at: new Date(), byUserId: req.user._id, note: `Severity override · ${old} → ${req.body.severity}` })
  await doc.save()
  emitIncidentUpdated(doc, { kind: 'severity_override', old, new: req.body.severity })
  res.json({ incident: doc.toObject() })
})

const priSchema = z.object({ priorityScore: z.number().int().min(0).max(100), reason: z.string().max(200).optional().default('') })
router.patch('/:ref/priority', validate(priSchema), async (req, res) => {
  const doc = await EmergencyReport.findOne({ ref: req.params.ref })
  if (!doc) return res.status(404).json({ error: 'not_found' })
  const old = doc.aiAnalysis?.priorityScore
  doc.overrides = doc.overrides || {}
  doc.overrides.priorityScore = { oldValue: old, newValue: req.body.priorityScore, byUserId: req.user._id, at: new Date(), reason: req.body.reason }
  doc.aiAnalysis.priorityScore = req.body.priorityScore
  doc.statusHistory.push({ status: doc.status, at: new Date(), byUserId: req.user._id, note: `Priority override · ${old} → ${req.body.priorityScore}` })
  await doc.save()
  emitIncidentUpdated(doc, { kind: 'priority_override', old, new: req.body.priorityScore })
  res.json({ incident: doc.toObject() })
})

const assignSchema = z.object({ team: z.string().min(1).max(60) })
router.patch('/:ref/assign', validate(assignSchema), async (req, res) => {
  const doc = await EmergencyReport.findOneAndUpdate(
    { ref: req.params.ref },
    {
      assignedTeam: req.body.team,
      status: 'assigned',
      $push: { statusHistory: { status: 'assigned', at: new Date(), byUserId: req.user._id, note: `Assigned to ${req.body.team}` } }
    },
    { new: true }
  )
  if (!doc) return res.status(404).json({ error: 'not_found' })
  emitIncidentUpdated(doc, { kind: 'assigned', team: req.body.team })
  res.json({ incident: doc })
})

const statusSchema = z.object({ status: z.enum(STATUSES), note: z.string().max(200).optional().default('') })
router.patch('/:ref/status', validate(statusSchema), async (req, res) => {
  const doc = await EmergencyReport.findOne({ ref: req.params.ref })
  if (!doc) return res.status(404).json({ error: 'not_found' })
  const prev = doc.status
  doc.status = req.body.status
  doc.statusHistory.push({ status: req.body.status, at: new Date(), byUserId: req.user._id, note: req.body.note || `${prev} → ${req.body.status}` })
  if (req.body.status === 'resolved' && !doc.resolvedAt) {
    doc.resolvedAt = new Date()
    if (doc.verifiedAt) {
      doc.responseTimeS = Math.max(0, Math.round((doc.resolvedAt - doc.verifiedAt) / 1000))
    }
  }
  await doc.save()
  emitIncidentUpdated(doc, { kind: 'status', old: prev, new: req.body.status })
  res.json({ incident: doc.toObject() })
})

export default router
