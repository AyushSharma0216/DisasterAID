import { Router } from 'express'
import { z } from 'zod'
import { customAlphabet } from 'nanoid'
import EmergencyReport, { CATEGORIES, SEVERITIES } from '../models/EmergencyReport.js'
import { validate } from '../middleware/validate.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { requireDb } from '../config/db.js'
import { analyzeReport, findDuplicates } from '../services/aiClient.js'
import { emitIncidentCreated } from '../sockets/index.js'

const router = Router()
const refId = customAlphabet('0123456789', 6)

const createSchema = z.object({
  category:    z.enum(CATEGORIES),
  description: z.string().max(1500).default(''),
  address:     z.string().max(240).default(''),
  coords:      z.tuple([z.number(), z.number()]), // [lng, lat]
  media:       z.array(z.object({
    filename: z.string(),
    originalName: z.string().optional(),
    size: z.number().optional(),
    mimeType: z.string().optional(),
    kind: z.enum(['image','video']).optional(),
    url: z.string(),
  })).max(6).default([]),
  reporterSeverityHint: z.enum([...SEVERITIES, '']).optional().default(''),
  submittedVia: z.enum(['web','sos']).optional().default('web'),
})

function refNumber() {
  const yr = new Date().getFullYear()
  return `EMR-${yr}-${refId()}`
}

// POST /api/reports  (citizen)
router.post('/', requireAuth, requireRole('citizen','admin'), requireDb, validate(createSchema), async (req, res) => {
  const b = req.body

  // Real AI (Python service) with keyword fallback — same shape either way.
  const ai = await analyzeReport({
    description: b.description,
    hintedCategory: b.category,
    hintedSeverity: b.reporterSeverityHint,
    imageUrls: b.media.filter(m => m.kind === 'image').map(m => m.url),
    address: b.address,
  })

  // Nearby same-category count for context (independent of AI service)
  let nearbyCount = 0
  try {
    nearbyCount = await EmergencyReport.countDocuments({
      category: b.category,
      status: { $ne: 'resolved' },
      location: { $near: { $geometry: { type: 'Point', coordinates: b.coords }, $maxDistance: 1500 } }
    })
  } catch {}

  // Pull up to 10 nearby candidates (text + coords), then ask AI which are duplicates
  let duplicates = []
  try {
    const candDocs = await EmergencyReport.find({
      status: { $ne: 'resolved' },
      location: { $near: { $geometry: { type: 'Point', coordinates: b.coords }, $maxDistance: 2500 } },
    }).limit(10).lean()
    if (candDocs.length) {
      duplicates = await findDuplicates({
        description: b.description,
        category: ai.category,
        coords: b.coords,
        candidates: candDocs.map(d => ({
          ref: d.ref,
          description: d.description || '',
          category: d.category,
          coords: d.location?.coordinates,
        })),
      })
    }
  } catch {}

  const now = new Date()
  const report = await EmergencyReport.create({
    ref: refNumber(),
    reporterId: req.user._id,
    anonymous: false,
    category: b.category,
    description: b.description,
    address: b.address,
    location: { type: 'Point', coordinates: b.coords },
    media: b.media,
    status: 'analyzed',
    reporterSeverityHint: b.reporterSeverityHint,
    submittedVia: b.submittedVia,
    aiAnalysis: { ...ai, nearbyCount },
    statusHistory: [
      { status: 'submitted', at: now, byUserId: req.user._id, note: 'Report created by citizen' },
      { status: 'analyzed',  at: new Date(now.getTime() + 500), note: `${ai.modelVersion} · ${ai.category} · ${ai.severity}` },
    ],
  })
  emitIncidentCreated(report)
  res.status(201).json({ report, duplicates })
})

// GET /api/reports/mine
router.get('/mine', requireAuth, requireRole('citizen','admin'), requireDb, async (req, res) => {
  const reports = await EmergencyReport.find({ reporterId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()
  res.json({ reports })
})

// GET /api/reports/mine/stats — aggregate counts for citizen profile
router.get('/mine/stats', requireAuth, requireDb, async (req, res) => {
  const agg = await EmergencyReport.aggregate([
    { $match: { reporterId: req.user._id } },
    { $group: {
      _id: null,
      total:       { $sum: 1 },
      verified:    { $sum: { $cond: [{ $in: ['$status', ['verified','assigned','in_progress','resolved']] }, 1, 0] } },
      resolved:    { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
      rejected:    { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
      pending:     { $sum: { $cond: [{ $in: ['$status', ['submitted','analyzed']] }, 1, 0] } },
      sos:         { $sum: { $cond: [{ $eq: ['$submittedVia', 'sos'] }, 1, 0] } },
    } },
  ])
  const first = await EmergencyReport.findOne({ reporterId: req.user._id })
    .sort({ createdAt: 1 }).select('createdAt').lean()
  res.json({
    stats: agg[0] || { total: 0, verified: 0, resolved: 0, rejected: 0, pending: 0, sos: 0 },
    firstReportAt: first?.createdAt || null,
  })
})

// GET /api/reports/nearby?lng=&lat=&radiusKm=
router.get('/nearby', requireAuth, requireDb, async (req, res) => {
  const lng = parseFloat(req.query.lng), lat = parseFloat(req.query.lat)
  const radiusKm = Math.min(50, Math.max(0.5, parseFloat(req.query.radiusKm) || 10))
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    return res.status(400).json({ error: 'invalid_coords' })
  }
  const reports = await EmergencyReport.find({
    // Citizens only see reports authority has at least verified. Unverified /
    // rejected / resolved are hidden to prevent panic from fake or stale claims.
    status: { $in: ['verified', 'assigned', 'in_progress'] },
    location: {
      $near: { $geometry: { type: 'Point', coordinates: [lng, lat] }, $maxDistance: radiusKm * 1000 }
    }
  }).limit(200).lean()
  res.json({ reports, centre: [lng, lat], radiusKm })
})

// GET /api/reports/:ref  (public — limited payload)
router.get('/:ref', requireDb, async (req, res) => {
  const r = await EmergencyReport.findOne({ ref: req.params.ref }).lean()
  if (!r) return res.status(404).json({ error: 'not_found' })
  res.json({ report: r })
})

export default router
