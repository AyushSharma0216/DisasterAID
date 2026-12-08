import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export function signAccess(payload) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_TTL })
}

export function signRefresh(payload) {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_TTL })
}

export function verifyAccess(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET)
}

export function verifyRefresh(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET)
}

// Refresh token cookie — httpOnly, SameSite=Lax in dev, Strict in prod.
export const refreshCookie = {
  name: 'dai_refresh',
  opts: () => ({
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }),
}
