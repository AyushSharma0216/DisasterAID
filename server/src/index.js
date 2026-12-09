import http from 'node:http'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'

import { env } from './config/env.js'
import { connectDB, dbReady } from './config/db.js'
import authRouter from './routes/auth.js'
import reportsRouter from './routes/reports.js'
import uploadsRouter from './routes/uploads.js'
import incidentsRouter from './routes/incidents.js'
import analyticsRouter from './routes/analytics.js'
import chatRouter from './routes/chat.js'
import usersRouter from './routes/users.js'
import { notFound, errorHandler } from './middleware/error.js'
import { UPLOAD_DIR } from './middleware/uploadLocal.js'
import { initSockets } from './sockets/index.js'

const app = express()

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }))
app.use(express.json({ limit: '2mb' }))
app.use(cookieParser())
app.use(morgan('dev'))

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    db: dbReady(),
    aiUrl: env.AI_SERVICE_URL || null,
    chat: Boolean(env.GEMINI_API_KEY),
    time: new Date().toISOString()
  })
})

app.use('/api/auth', authRouter)
app.use('/api/reports', reportsRouter)
app.use('/api/uploads', uploadsRouter)
app.use('/api/incidents', incidentsRouter)
app.use('/api/analytics', analyticsRouter)
app.use('/api/chat', chatRouter)
app.use('/api/users', usersRouter)

// Serve uploaded media
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', fallthrough: false }))

app.use('/api', notFound)
app.use(errorHandler)

const server = http.createServer(app)
initSockets(server)

server.listen(env.PORT, () => {
  console.log(`[server] http://localhost:${env.PORT}  ·  ws /ws  (db wiring in background)`)
})

;(async function connectLoop() {
  try {
    await connectDB()
    console.log(`[db] connected · ${env.MONGODB_URI.replace(/:\/\/[^@]*@/, '://<redacted>@')}`)
  } catch (e) {
    console.warn(`[db] not reachable (${e.message}); retry in 10s`)
    setTimeout(connectLoop, 10000)
  }
})()
