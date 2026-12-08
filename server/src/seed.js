// Seeds one admin, one authority and one rescue account so you can log in
// to any role on day one. Citizens register themselves via the UI.
import mongoose from 'mongoose'
import { env } from './config/env.js'
import { connectDB } from './config/db.js'
import User from './models/User.js'

const SEED = [
  { name: 'Ops Director', email: 'authority@disasteraid.local', role: 'authority', region: 'MH-07', password: 'password123' },
  { name: 'System Admin', email: 'admin@disasteraid.local',     role: 'admin',     region: 'MH-07', password: 'password123' },
  { name: 'Demo Citizen', email: 'citizen@disasteraid.local',   role: 'citizen',   region: 'MH-07', password: 'password123' },
]

async function main() {
  await connectDB()
  console.log('[seed] connected')
  for (const s of SEED) {
    const exists = await User.findOne({ email: s.email })
    if (exists) {
      console.log(`[seed] exists · ${s.email} (${exists.role})`)
      continue
    }
    const user = new User({ name: s.name, email: s.email, role: s.role, region: s.region })
    await user.setPassword(s.password)
    await user.save()
    console.log(`[seed] created · ${s.email} (${s.role})  password: ${s.password}`)
  }
  await mongoose.disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
