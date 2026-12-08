import mongoose from 'mongoose'
import { env } from './env.js'

export function dbReady() {
  return mongoose.connection.readyState === 1
}

export async function connectDB() {
  mongoose.set('strictQuery', true)
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
}

export function requireDb(req, res, next) {
  if (dbReady()) return next()
  res.status(503).json({
    error: 'database_unavailable',
    hint: 'Start MongoDB locally or configure MONGODB_URI.'
  })
}
