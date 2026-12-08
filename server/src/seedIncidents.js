// Seeds a handful of realistic Mumbai-area emergency reports for demos.
// Idempotent on EMR ref.
import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import User from './models/User.js'
import EmergencyReport from './models/EmergencyReport.js'
import { classify } from './services/aiStub.js'

const CITIZEN_EMAIL = 'citizen@disasteraid.local'

const SEEDS = [
  { ref: 'EMR-2026-000412', category: 'flood',     coords: [72.8469, 19.1197], address: 'Andheri East, Mumbai',    description: 'Submerged main road, stranded vehicles, drainage overwhelmed' },
  { ref: 'EMR-2026-000409', category: 'fire',      coords: [73.0587, 19.2994], address: 'Bhiwandi warehouse',      description: 'Fire at warehouse, thick smoke rising, spreading rapidly' },
  { ref: 'EMR-2026-000417', category: 'collapse',  coords: [72.8362, 19.0692], address: 'Khar West',               description: 'Building wall collapsed on lane, multiple people trapped' },
  { ref: 'EMR-2026-000421', category: 'flood',     coords: [72.9070, 19.1176], address: 'Powai',                   description: 'Basement parking lots flooded, cars submerged' },
  { ref: 'EMR-2026-000415', category: 'flood',     coords: [72.8691, 19.0433], address: 'Sion',                    description: 'Water up to waist near subway, trains stopped' },
  { ref: 'EMR-2026-000419', category: 'road',      coords: [72.8406, 19.0544], address: 'Bandra',                  description: 'Tree down blocking road, major traffic jam' },
  { ref: 'EMR-2026-000402', category: 'flood',     coords: [72.8880, 19.0728], address: 'Kurla',                   description: 'People stuck on rooftops, urgent evacuation needed' },
  { ref: 'EMR-2026-000430', category: 'landslide', coords: [72.9323, 19.1104], address: 'Vikhroli hill road',      description: 'Landslide on hill road blocking access' },
  { ref: 'EMR-2026-000428', category: 'fire',      coords: [72.9950, 19.1500], address: 'Mulund outskirts',        description: 'Small grass fire, under control' },
  { ref: 'EMR-2026-000435', category: 'flood',     coords: [72.8311, 19.0176], address: 'Dadar market',            description: 'Localized flooding in market lanes' },
]

async function main() {
  await connectDB()
  console.log('[seed-incidents] connected')
  const citizen = await User.findOne({ email: CITIZEN_EMAIL })
  if (!citizen) {
    console.error('[seed-incidents] run `npm run seed` first to create demo users')
    process.exit(1)
  }
  for (const s of SEEDS) {
    const exists = await EmergencyReport.findOne({ ref: s.ref })
    if (exists) { console.log(`[seed-incidents] exists · ${s.ref}`); continue }
    const ai = classify({ description: s.description, hintedCategory: s.category })
    await EmergencyReport.create({
      ref: s.ref,
      reporterId: citizen._id,
      category: s.category,
      description: s.description,
      address: s.address,
      location: { type: 'Point', coordinates: s.coords },
      status: 'analyzed',
      aiAnalysis: { ...ai, nearbyCount: 0 },
      statusHistory: [
        { status: 'submitted', note: 'Seeded demo' },
        { status: 'analyzed', note: `${ai.modelVersion} verdict` },
      ],
    })
    console.log(`[seed-incidents] created · ${s.ref} (${s.category})`)
  }
  await mongoose.disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
