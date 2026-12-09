// Citizen safety chatbot — proxies to Gemini. Never exposes the key.
import { Router } from 'express'
import { env } from '../config/env.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const SYSTEM = `You are DisasterAid, a calm safety assistant for citizens in India during emergencies.
Rules:
- Keep replies under 90 words. Lead with the single most important action.
- Use short bullets when giving steps (max 5).
- If the situation is life-threatening, ALWAYS begin with: "Dial 112 now."
- Never promise a specific response time.
- If unsure, say so and recommend filing a report in DisasterAid or dialling 112.
- Refuse unrelated requests briefly. No medical dosages, no legal advice.
- Do not invent facts about specific locations.`

router.get('/status', (req, res) => {
  res.json({ enabled: Boolean(env.GEMINI_API_KEY), model: env.GEMINI_MODEL })
})

router.post('/safety', requireAuth, async (req, res) => {
  if (!env.GEMINI_API_KEY) {
    return res.status(503).json({ error: 'chat_disabled', hint: 'Set GEMINI_API_KEY in server/.env' })
  }
  const { messages = [], message = '' } = req.body || {}
  const history = Array.isArray(messages) ? messages.slice(-10) : []
  const userTurn = String(message || '').trim()
  if (!userTurn) return res.status(400).json({ error: 'message_required' })

  const contents = [
    ...history
      .filter(m => m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'model'))
      .map(m => ({ role: m.role, parts: [{ text: m.text }] })),
    { role: 'user', parts: [{ text: userTurn }] },
  ]

  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 30000)
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/${env.GEMINI_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { role: 'user', parts: [{ text: SYSTEM }] },
          contents,
          generationConfig: { maxOutputTokens: 300, temperature: 0.4 },
          safetySettings: [
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
          ],
        }),
        signal: ctrl.signal,
      }
    )
    clearTimeout(t)
    if (!r.ok) {
      const txt = await r.text().catch(() => '')
      console.warn(`[chat] gemini ${r.status}: ${txt.slice(0, 200)}`)
      return res.status(502).json({ error: 'gemini_failed', status: r.status })
    }
    const body = await r.json()
    const text =
      body?.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join('\n').trim() || ''
    if (!text) return res.status(502).json({ error: 'empty_response' })
    res.json({ reply: text, model: env.GEMINI_MODEL })
  } catch (e) {
    console.warn(`[chat] failed: ${e.message}`)
    res.status(502).json({ error: 'chat_failed', hint: e.message })
  }
})

export default router
