import { Router } from 'express'
import { z } from 'zod'
import User from '../models/User.js'
import { validate } from '../middleware/validate.js'
import { requireAuth } from '../middleware/auth.js'
import { requireDb } from '../config/db.js'
import { signAccess, signRefresh, verifyRefresh, refreshCookie } from '../services/token.js'

const router = Router()

const emailSchema    = z.string().email().max(120).trim().toLowerCase()
const passwordSchema = z.string().min(8).max(100)

const registerSchema = z.object({
  name:        z.string().min(2).max(80).trim(),
  email:       emailSchema,
  phoneNumber: z.string().max(20).optional().default(''),
  password:    passwordSchema,
  region:      z.string().max(40).optional().default('MH-07'),
})

const loginSchema = z.object({
  email:    emailSchema,
  password: passwordSchema,
})

function issueTokens(user) {
  const payload = { sub: user._id.toString(), role: user.role }
  return { accessToken: signAccess(payload), refreshToken: signRefresh(payload) }
}

// POST /api/auth/register  (citizen self-serve only)
router.post('/register', requireDb, validate(registerSchema), async (req, res) => {
  const { name, email, phoneNumber, password, region } = req.body
  const existing = await User.findOne({ email })
  if (existing) return res.status(409).json({ error: 'email_taken' })

  const user = new User({ name, email, phoneNumber, role: 'citizen', region })
  await user.setPassword(password)
  user.lastLoginAt = new Date()
  await user.save()

  const { accessToken, refreshToken } = issueTokens(user)
  res.cookie(refreshCookie.name, refreshToken, refreshCookie.opts())
  res.status(201).json({ user: user.toPublic(), accessToken })
})

// POST /api/auth/login
router.post('/login', requireDb, validate(loginSchema), async (req, res) => {
  const { email, password } = req.body
  const user = await User.findOne({ email }).select('+passwordHash')
  if (!user) return res.status(401).json({ error: 'invalid_credentials' })
  if (user.status === 'suspended') {
    return res.status(403).json({
      error: 'account_blocked',
      reason: user.suspensionReason || 'Repeated violations of reporting guidelines.',
      at:     user.suspendedAt,
    })
  }
  const ok = await user.verifyPassword(password)
  if (!ok) return res.status(401).json({ error: 'invalid_credentials' })

  user.lastLoginAt = new Date()
  await user.save()

  const { accessToken, refreshToken } = issueTokens(user)
  res.cookie(refreshCookie.name, refreshToken, refreshCookie.opts())
  res.json({ user: user.toPublic(), accessToken })
})

// POST /api/auth/refresh
router.post('/refresh', requireDb, async (req, res) => {
  const cookieToken = req.cookies?.[refreshCookie.name]
  if (!cookieToken) return res.status(401).json({ error: 'no_refresh' })
  try {
    const payload = verifyRefresh(cookieToken)
    const user = await User.findById(payload.sub)
    if (!user || user.status !== 'active') return res.status(401).json({ error: 'invalid_refresh' })
    const { accessToken, refreshToken } = issueTokens(user)
    res.cookie(refreshCookie.name, refreshToken, refreshCookie.opts())
    res.json({ user: user.toPublic(), accessToken })
  } catch {
    res.status(401).json({ error: 'invalid_refresh' })
  }
})

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie(refreshCookie.name, { path: '/api/auth' })
  res.json({ ok: true })
})

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user.toPublic() })
})

// PATCH /api/auth/me — update own profile (name, phone, region)
const profileUpdate = z.object({
  name:        z.string().min(2).max(80).trim().optional(),
  phoneNumber: z.string().max(20).optional(),
  region:      z.string().max(40).optional(),
})
router.patch('/me', requireAuth, requireDb, validate(profileUpdate), async (req, res) => {
  const u = await User.findByIdAndUpdate(req.user._id, req.body, { new: true })
  if (!u) return res.status(404).json({ error: 'not_found' })
  res.json({ user: u.toPublic() })
})

// POST /api/auth/change-password
const pwChange = z.object({
  currentPassword: passwordSchema,
  newPassword:     passwordSchema,
})
router.post('/change-password', requireAuth, requireDb, validate(pwChange), async (req, res) => {
  const u = await User.findById(req.user._id).select('+passwordHash')
  if (!u) return res.status(404).json({ error: 'not_found' })
  const ok = await u.verifyPassword(req.body.currentPassword)
  if (!ok) return res.status(401).json({ error: 'invalid_current_password' })
  await u.setPassword(req.body.newPassword)
  await u.save()
  res.json({ ok: true })
})

export default router
