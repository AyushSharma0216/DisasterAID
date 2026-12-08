// Minimal toast bus. Any file can `pushToast({ title, body, tone })`.
import { useEffect, useState } from 'react'

const listeners = new Set()
let seq = 0

export function pushToast({ title, body = '', tone = 'high', ttlMs = 5200 }) {
  const t = { id: ++seq, title, body, tone, at: Date.now(), ttlMs }
  listeners.forEach(fn => fn(t))
  return t.id
}

const TONE = {
  high:     { bg: '#E77B4518', border: '#E77B4544', dot: '#E77B45' },
  critical: { bg: '#D94B4518', border: '#D94B4544', dot: '#D94B45' },
  resolved: { bg: '#57987518', border: '#57987544', dot: '#579875' },
  low:      { bg: '#8A9B8F18', border: '#8A9B8F44', dot: '#8A9B8F' },
  medium:   { bg: '#D8A54A18', border: '#D8A54A44', dot: '#D8A54A' },
}

export default function ToastHost() {
  const [items, setItems] = useState([])
  useEffect(() => {
    const onToast = (t) => {
      setItems(xs => [...xs, t])
      setTimeout(() => setItems(xs => xs.filter(x => x.id !== t.id)), t.ttlMs)
    }
    listeners.add(onToast)
    return () => listeners.delete(onToast)
  }, [])
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 items-end">
      {items.map(t => {
        const tone = TONE[t.tone] || TONE.high
        return (
          <div key={t.id}
               className="pointer-events-auto panel min-w-[260px] max-w-[360px] px-3.5 py-3 flex items-start gap-3 shadow-xl"
               style={{ background: tone.bg, borderColor: tone.border }}>
            <span className="mt-1 inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ background: tone.dot }} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-ink">{t.title}</div>
              {t.body && <div className="mt-0.5 text-[12px] text-ink-mut leading-snug">{t.body}</div>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
