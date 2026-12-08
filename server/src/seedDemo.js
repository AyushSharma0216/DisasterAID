// Photogenic demo dataset: ~28 Mumbai-area incidents spread across the last 14
// days with varied categories / severities / statuses so every dashboard chart
// has shape and the priority queue has real work in it.
//
// Idempotent on each `ref`.

import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import User from './models/User.js'
import EmergencyReport from './models/EmergencyReport.js'
import { classify } from './services/aiStub.js'

const CITIZEN_EMAIL   = 'citizen@disasteraid.local'
const AUTHORITY_EMAIL = 'authority@disasteraid.local'

// Status progression per record; dates offset backwards from now.
// severityHint lets us pin high/critical reliably where we want it.
const SEEDS = [
  // ── Active, critical / high (today) ─────────────────────────────────────
  { ref: 'EMR-2026-900001', ageHours: 0.5,  cat: 'fire',      coords: [72.8362, 19.0692], address: 'Khar West warehouse',       desc: 'Massive fire with thick smoke, multiple people trapped on upper floor',           status: 'verified',   sevHint: 'critical', verifiedAgo: 0.3 },
  { ref: 'EMR-2026-900002', ageHours: 1.1,  cat: 'collapse',  coords: [72.8311, 19.0176], address: 'Dadar East, chawl',          desc: 'Building wall collapsed onto the lane, casualties reported',                       status: 'assigned',   sevHint: 'critical', team: 'Heavy Rescue Unit 2', verifiedAgo: 0.8, assignedAgo: 0.6 },
  { ref: 'EMR-2026-900003', ageHours: 1.7,  cat: 'flood',     coords: [72.8469, 19.1197], address: 'Andheri East subway',        desc: 'Water rising fast, commuters stranded, severe flooding',                            status: 'in_progress',sevHint: 'high',     team: 'Flood Response Alpha', verifiedAgo: 1.3, assignedAgo: 1.1 },
  { ref: 'EMR-2026-900004', ageHours: 2.4,  cat: 'fire',      coords: [73.0587, 19.2994], address: 'Bhiwandi godown row',        desc: 'Fire spreading rapidly through warehouse, wind-driven',                             status: 'in_progress',sevHint: 'high',     team: 'Fire Station Bravo',   verifiedAgo: 2.0, assignedAgo: 1.7 },

  // ── Verified, awaiting assignment ───────────────────────────────────────
  { ref: 'EMR-2026-900005', ageHours: 3.2,  cat: 'flood',     coords: [72.9070, 19.1176], address: 'Powai basement parking',     desc: 'Submerged vehicles, water entered basement',                                        status: 'verified',   sevHint: 'high',     verifiedAgo: 2.4 },
  { ref: 'EMR-2026-900006', ageHours: 4.0,  cat: 'road',      coords: [72.8406, 19.0544], address: 'Bandra WEH junction',        desc: 'Tree down blocking the highway, major traffic jam',                                 status: 'verified',   sevHint: 'medium',   verifiedAgo: 3.1 },
  { ref: 'EMR-2026-900007', ageHours: 4.8,  cat: 'landslide', coords: [72.9323, 19.1104], address: 'Vikhroli hill road',         desc: 'Landslide blocked access, pedestrians stranded',                                    status: 'verified',   sevHint: 'medium',   verifiedAgo: 3.9 },

  // ── Fresh, analyzed but not yet verified (priority queue) ───────────────
  { ref: 'EMR-2026-900008', ageHours: 0.2,  cat: 'fire',      coords: [72.8475, 19.0176], address: 'Sewri chemical unit',        desc: 'Fire with chemical smell, evacuation needed',                                       status: 'analyzed',   sevHint: 'critical' },
  { ref: 'EMR-2026-900009', ageHours: 0.3,  cat: 'collapse',  coords: [72.8311, 19.0176], address: 'Girgaon old building',       desc: 'Cracking sounds and leaning walls, residents evacuated',                            status: 'analyzed',   sevHint: 'high' },
  { ref: 'EMR-2026-900010', ageHours: 0.4,  cat: 'flood',     coords: [72.8691, 19.0433], address: 'Sion station approach',      desc: 'Water up to waist near station, trains stopped',                                    status: 'analyzed',   sevHint: 'high' },
  { ref: 'EMR-2026-900011', ageHours: 0.6,  cat: 'road',      coords: [72.9950, 19.1500], address: 'Mulund link road',           desc: 'Major pothole causing vehicle pile-up',                                             status: 'analyzed',   sevHint: 'medium' },
  { ref: 'EMR-2026-900012', ageHours: 1.3,  cat: 'fire',      coords: [72.9950, 19.1500], address: 'Mulund shanty',              desc: 'Small localised fire, under control',                                                status: 'analyzed',   sevHint: 'low' },
  { ref: 'EMR-2026-900013', ageHours: 2.0,  cat: 'other',     coords: [72.8880, 19.0728], address: 'Kurla industrial strip',      desc: 'Gas leak suspected, strong smell reported',                                         status: 'analyzed',   sevHint: 'high' },

  // ── Resolved recently (today + yesterday) to feed response-time chart ───
  { ref: 'EMR-2026-900014', ageHours: 5.5,  cat: 'flood',     coords: [72.8311, 19.0176], address: 'Dadar market lanes',         desc: 'Localised flooding in market, drains cleared',                                       status: 'resolved',   sevHint: 'low',    team: 'Sanitation Crew 5',   verifiedAgo: 5.0, assignedAgo: 4.8, resolvedAgo: 4.2 },
  { ref: 'EMR-2026-900015', ageHours: 7.2,  cat: 'road',      coords: [72.8406, 19.0544], address: 'Linking Rd junction',        desc: 'Tree down cleared, road reopened',                                                   status: 'resolved',   sevHint: 'medium', team: 'Municipal Clearance', verifiedAgo: 6.7, assignedAgo: 6.4, resolvedAgo: 5.9 },
  { ref: 'EMR-2026-900016', ageHours: 9.5,  cat: 'fire',      coords: [72.9950, 19.1500], address: 'Mulund outskirts',           desc: 'Grass fire contained by local responders',                                           status: 'resolved',   sevHint: 'low',    team: 'Fire Station Alpha',  verifiedAgo: 9.0, assignedAgo: 8.8, resolvedAgo: 8.3 },

  // ── Older history (past 14 days), mixed outcomes ────────────────────────
  { ref: 'EMR-2026-900017', ageHours: 26,   cat: 'flood',     coords: [72.8777, 19.0760], address: 'Nariman Point',              desc: 'Minor street flooding after high tide, drained within an hour',                     status: 'resolved',   sevHint: 'low',    team: 'Sanitation Crew 5',   verifiedAgo: 25,  assignedAgo: 24.7, resolvedAgo: 24 },
  { ref: 'EMR-2026-900018', ageHours: 48,   cat: 'fire',      coords: [73.0587, 19.2994], address: 'Bhiwandi scrap yard',        desc: 'Fire quickly contained, no injuries',                                                status: 'resolved',   sevHint: 'medium', team: 'Fire Station Bravo',  verifiedAgo: 47.5, assignedAgo: 47.2, resolvedAgo: 46 },
  { ref: 'EMR-2026-900019', ageHours: 60,   cat: 'collapse',  coords: [72.8362, 19.0692], address: 'Khar scaffolding',           desc: 'Partial scaffolding collapse, no casualties',                                        status: 'resolved',   sevHint: 'high',   team: 'Heavy Rescue Unit 2', verifiedAgo: 59,  assignedAgo: 58.6, resolvedAgo: 56 },
  { ref: 'EMR-2026-900020', ageHours: 80,   cat: 'flood',     coords: [72.8469, 19.1197], address: 'Andheri underpass',          desc: 'Monsoon runoff flooded underpass briefly',                                           status: 'resolved',   sevHint: 'medium', team: 'Flood Response Alpha',verifiedAgo: 79,  assignedAgo: 78.7, resolvedAgo: 77.5 },
  { ref: 'EMR-2026-900021', ageHours: 100,  cat: 'earthquake',coords: [72.8777, 19.0760], address: 'Central Mumbai',             desc: 'Minor tremor felt widely, no damage reported',                                       status: 'resolved',   sevHint: 'low',    team: 'Seismic Monitor Unit', verifiedAgo: 99, assignedAgo: 98.5, resolvedAgo: 96 },
  { ref: 'EMR-2026-900022', ageHours: 140,  cat: 'road',      coords: [72.8406, 19.0544], address: 'Western Express Hwy',        desc: 'Multi-vehicle collision, both lanes blocked',                                        status: 'resolved',   sevHint: 'high',   team: 'Highway Rescue',       verifiedAgo: 138, assignedAgo: 137, resolvedAgo: 134 },
  { ref: 'EMR-2026-900023', ageHours: 170,  cat: 'fire',      coords: [72.8311, 19.0176], address: 'Dadar restaurant',           desc: 'Kitchen fire, contained by staff',                                                   status: 'resolved',   sevHint: 'low',    team: 'Fire Station Alpha',   verifiedAgo: 169, assignedAgo: 168.6, resolvedAgo: 167 },
  { ref: 'EMR-2026-900024', ageHours: 200,  cat: 'landslide', coords: [72.9323, 19.1104], address: 'Vikhroli slope',             desc: 'Minor landslide after rain, no injuries',                                            status: 'resolved',   sevHint: 'medium', team: 'Mountain Rescue',      verifiedAgo: 198, assignedAgo: 197, resolvedAgo: 194 },
  { ref: 'EMR-2026-900025', ageHours: 240,  cat: 'flood',     coords: [72.8880, 19.0728], address: 'Kurla sector',               desc: 'Street flooded briefly after downpour',                                              status: 'resolved',   sevHint: 'medium', team: 'Sanitation Crew 5',    verifiedAgo: 239, assignedAgo: 238, resolvedAgo: 235 },
  { ref: 'EMR-2026-900026', ageHours: 280,  cat: 'fire',      coords: [72.9950, 19.1500], address: 'Mulund bush line',           desc: 'Grass fire spread from highway, contained',                                          status: 'resolved',   sevHint: 'medium', team: 'Fire Station Bravo',   verifiedAgo: 278, assignedAgo: 277, resolvedAgo: 274 },
  { ref: 'EMR-2026-900027', ageHours: 310,  cat: 'collapse',  coords: [72.8362, 19.0692], address: 'Khar old chawl',             desc: 'Partial roof collapse, residents relocated',                                         status: 'resolved',   sevHint: 'high',   team: 'Heavy Rescue Unit 2',  verifiedAgo: 308, assignedAgo: 307, resolvedAgo: 303 },

  // ── Rejected (edge case for the inspector) ──────────────────────────────
  { ref: 'EMR-2026-900028', ageHours: 6,    cat: 'other',     coords: [72.8777, 19.0760], address: 'Gateway of India',           desc: 'Smoke seen but turned out to be street vendor cooking',                              status: 'rejected',   sevHint: 'low',    rejectedAgo: 5.5 },
]

function hoursAgo(h) { return new Date(Date.now() - h * 3600 * 1000) }

async function main() {
  await connectDB()
  console.log('[seed-demo] connected')

  const citizen = await User.findOne({ email: CITIZEN_EMAIL })
  const authority = await User.findOne({ email: AUTHORITY_EMAIL })
  if (!citizen || !authority) {
    console.error('[seed-demo] run `npm run seed` first to create demo users')
    process.exit(1)
  }

  // Wipe prior demo records so re-running always produces the expected shape.
  await EmergencyReport.deleteMany({ ref: { $in: SEEDS.map(s => s.ref) } })

  let created = 0
  for (const s of SEEDS) {
    const createdAt = hoursAgo(s.ageHours)
    const ai = classify({
      description: s.desc,
      hintedCategory: s.cat,
      hintedSeverity: s.sevHint,
    })
    const statusHistory = [
      { status: 'submitted', at: createdAt, byUserId: citizen._id, note: 'Report created by citizen' },
      { status: 'analyzed',  at: new Date(createdAt.getTime() + 500), note: `${ai.modelVersion} verdict` },
    ]
    const doc = {
      ref: s.ref,
      reporterId: citizen._id,
      category: s.cat,
      description: s.desc,
      address: s.address,
      location: { type: 'Point', coordinates: s.coords },
      status: s.status,
      reporterSeverityHint: s.sevHint,
      aiAnalysis: { ...ai, nearbyCount: 0 },
      statusHistory,
      createdAt,
      updatedAt: createdAt,
    }
    if (s.verifiedAgo != null) {
      const at = hoursAgo(s.verifiedAgo)
      doc.verifiedAt = at; doc.verifiedByUserId = authority._id
      doc.statusHistory.push({ status: 'verified', at, byUserId: authority._id, note: 'Verified by Ops Director' })
    }
    if (s.team) {
      const at = hoursAgo(s.assignedAgo ?? Math.max(0.05, (s.verifiedAgo ?? 1) - 0.2))
      doc.assignedTeam = s.team
      doc.statusHistory.push({ status: 'assigned', at, byUserId: authority._id, note: `Assigned to ${s.team}` })
      if (s.status === 'in_progress') {
        doc.statusHistory.push({ status: 'in_progress', at: new Date(at.getTime() + 15 * 60 * 1000), byUserId: authority._id, note: 'Team on scene' })
      }
    }
    if (s.resolvedAgo != null) {
      const at = hoursAgo(s.resolvedAgo)
      doc.resolvedAt = at
      doc.statusHistory.push({ status: 'resolved', at, byUserId: authority._id, note: 'Incident resolved' })
      if (doc.verifiedAt) {
        doc.responseTimeS = Math.max(0, Math.round((at - doc.verifiedAt) / 1000))
      }
    }
    if (s.rejectedAgo != null) {
      const at = hoursAgo(s.rejectedAgo)
      doc.statusHistory.push({ status: 'rejected', at, byUserId: authority._id, note: 'Not an emergency after review' })
    }
    await EmergencyReport.create(doc)
    created += 1
  }
  console.log(`[seed-demo] created ${created} records across 14 days`)
  await mongoose.disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
