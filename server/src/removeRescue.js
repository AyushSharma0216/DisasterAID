// One-shot migration: remove the rescue role from the live DB.
import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import User from './models/User.js'

async function main() {
  await connectDB()
  const r = await User.deleteMany({ role: 'rescue' })
  console.log('[migrate] deleted rescue users:', r.deletedCount)
  await mongoose.disconnect()
}
main().catch(e => { console.error(e); process.exit(1) })
