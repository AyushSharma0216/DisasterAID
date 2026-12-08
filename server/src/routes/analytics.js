import { Router } from 'express'
import EmergencyReport from '../models/EmergencyReport.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { requireDb } from '../config/db.js'

const router = Router()
router.use(requireAuth, requireRole('authority','admin'), requireDb)

// GET /api/analytics/overview
router.get('/overview', async (req, res) => {
  const [total, byStatus, bySeverity, newToday, resolvedToday] = await Promise.all([
    EmergencyReport.countDocuments({}),
    EmergencyReport.aggregate([{ $group: { _id: '$status', c: { $sum: 1 } } }]),
    EmergencyReport.aggregate([{ $group: { _id: '$aiAnalysis.severity', c: { $sum: 1 } } }]),
    EmergencyReport.countDocuments({ createdAt: { $gte: new Date(Date.now() - 24*3600*1000) } }),
    EmergencyReport.countDocuments({ status: 'resolved', resolvedAt: { $gte: new Date(Date.now() - 24*3600*1000) } }),
  ])
  const status = Object.fromEntries(byStatus.map(r => [r._id, r.c]))
  const severity = Object.fromEntries(bySeverity.map(r => [r._id || 'unknown', r.c]))
  res.json({
    total,
    active:     (status.verified || 0) + (status.analyzed || 0) + (status.submitted || 0) + (status.assigned || 0) + (status.in_progress || 0),
    critical:   severity.critical || 0,
    unassigned: (status.verified || 0) + (status.analyzed || 0) + (status.submitted || 0),
    resolved:   status.resolved || 0,
    newToday,
    resolvedToday,
    status, severity,
  })
})

// GET /api/analytics/by-type
router.get('/by-type', async (req, res) => {
  const rows = await EmergencyReport.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $project: { _id: 0, type: '$_id', count: 1 } },
    { $sort: { count: -1 } },
  ])
  res.json({ rows })
})

// GET /api/analytics/by-severity
router.get('/by-severity', async (req, res) => {
  const rows = await EmergencyReport.aggregate([
    { $group: { _id: '$aiAnalysis.severity', count: { $sum: 1 } } },
    { $project: { _id: 0, severity: { $ifNull: ['$_id', 'unknown'] }, count: 1 } },
  ])
  const order = ['critical','high','medium','low','unknown']
  rows.sort((a,b) => order.indexOf(a.severity) - order.indexOf(b.severity))
  res.json({ rows })
})

// GET /api/analytics/trend?days=14
router.get('/trend', async (req, res) => {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 14))
  const since = new Date(Date.now() - days * 24 * 3600 * 1000)
  const rows = await EmergencyReport.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $project: { d: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } } },
    { $group: { _id: '$d', count: { $sum: 1 } } },
    { $project: { _id: 0, day: '$_id', count: 1 } },
    { $sort: { day: 1 } },
  ])
  // fill gaps
  const filled = []
  const d = new Date(since); d.setUTCHours(0,0,0,0)
  const today = new Date(); today.setUTCHours(0,0,0,0)
  while (d <= today) {
    const day = d.toISOString().slice(0,10)
    const found = rows.find(r => r.day === day)
    filled.push({ day, count: found?.count || 0 })
    d.setUTCDate(d.getUTCDate() + 1)
  }
  res.json({ rows: filled })
})

// GET /api/analytics/response-times — resolved reports' seconds, grouped by day
router.get('/response-times', async (req, res) => {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 14))
  const since = new Date(Date.now() - days * 24 * 3600 * 1000)
  const rows = await EmergencyReport.aggregate([
    { $match: { resolvedAt: { $gte: since }, responseTimeS: { $ne: null } } },
    { $project: {
        d: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt' } },
        s: '$responseTimeS'
    } },
    { $group: { _id: '$d', avgSec: { $avg: '$s' }, count: { $sum: 1 } } },
    { $project: { _id: 0, day: '$_id', avgMin: { $divide: ['$avgSec', 60] }, count: 1 } },
    { $sort: { day: 1 } },
  ])
  res.json({ rows })
})

export default router
