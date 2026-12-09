// Node → Python AI service bridge with graceful fallback to the keyword stub.
import { env } from '../config/env.js'
import { classify as stubClassify } from './aiStub.js'

const CACHE_MS = 5000
let ping = { known: false, ok: false, at: 0, flags: {} }

async function isUp() {
  const now = Date.now()
  if (ping.known && now - ping.at < CACHE_MS) return ping.ok
  if (!env.AI_SERVICE_URL) { ping = { known: true, ok: false, at: now, flags: {} }; return false }
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 1200)
    const res = await fetch(`${env.AI_SERVICE_URL}/health`, { signal: ctrl.signal })
    clearTimeout(t)
    const body = await res.json().catch(() => ({}))
    ping = { known: true, ok: res.ok && body?.ok === true, at: now, flags: body || {} }
  } catch { ping = { known: true, ok: false, at: now, flags: {} } }
  return ping.ok
}

export function flags() { return ping.flags }

// Convert local upload URLs (/uploads/xyz.jpg) → absolute so the AI service can fetch them
function publicise(urls = []) {
  const base = env.AI_PUBLIC_BASE.replace(/\/+$/, '')
  return urls.map(u => u.startsWith('http') ? u : `${base}${u.startsWith('/') ? '' : '/'}${u}`)
}

/** Returns an aiAnalysis object matching the Mongoose schema shape. */
export async function analyzeReport({ description, hintedCategory, hintedSeverity, imageUrls = [], address = '' }) {
  const up = await isUp()
  if (up) {
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 25000)
      const res = await fetch(`${env.AI_SERVICE_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': env.AI_SERVICE_KEY },
        body: JSON.stringify({
          description: description || '',
          hinted_category: hintedCategory || null,
          hinted_severity: hintedSeverity || '',
          image_urls: publicise(imageUrls),
          address: address || null,
        }),
        signal: ctrl.signal,
      })
      clearTimeout(t)
      if (!res.ok) throw new Error(`ai_${res.status}`)
      const b = await res.json()
      return {
        category: b.category,
        categoryConfidence: b.category_confidence,
        severity: b.severity,
        severityConfidence: b.severity_confidence,
        summary: b.summary,
        keywords: b.keywords || [],
        priorityScore: b.priority_score,
        modelVersion: b.model_version,
        imageVerdict: b.image_verdict || null,
        trust: b.trust || null,
        processedAt: new Date(),
      }
    } catch (e) {
      console.warn(`[ai] /analyze failed (${e.message}); falling back to stub`)
    }
  }
  // Fallback — same output shape, less intelligence.
  return stubClassify({ description, hintedCategory, hintedSeverity })
}

/** Ask the AI service which existing candidates look like duplicates of a new report. */
export async function findDuplicates({ description, category, coords, candidates = [] }) {
  const up = await isUp()
  if (!up || !candidates.length) return []
  try {
    const res = await fetch(`${env.AI_SERVICE_URL}/similarity`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': env.AI_SERVICE_KEY },
      body: JSON.stringify({ description, category, coords, candidates }),
    })
    if (!res.ok) throw new Error(`ai_${res.status}`)
    const b = await res.json()
    return (b.hits || []).filter(h => h.is_duplicate)
  } catch (e) {
    console.warn(`[ai] /similarity failed: ${e.message}`)
    return []
  }
}
