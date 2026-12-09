import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles, AlertCircle } from 'lucide-react'
import { chatApi } from '../../services/chatApi.js'

const STARTERS = [
  'I smell gas in my kitchen.',
  'Street is flooding, water above the kerb.',
  'My neighbour fell and is not responding.',
  'I see smoke from the floor above me.',
]

export default function SafetyChat() {
  const [enabled, setEnabled] = useState(null)
  const [model, setModel]     = useState('')
  const [messages, setMessages] = useState([])
  const [input, setInput]     = useState('')
  const [busy, setBusy]       = useState(false)
  const [error, setError]     = useState('')
  const scrollRef = useRef(null)

  useEffect(() => {
    chatApi.status()
      .then(s => { setEnabled(!!s.enabled); setModel(s.model || '') })
      .catch(() => setEnabled(false))
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, busy])

  async function send(text) {
    const userTurn = (text ?? input).trim()
    if (!userTurn || busy) return
    setInput('')
    setError('')
    const history = messages.map(m => ({ role: m.role, text: m.text }))
    const next = [...messages, { role: 'user', text: userTurn }]
    setMessages(next)
    setBusy(true)
    try {
      const r = await chatApi.safety(userTurn, history)
      setMessages(m => [...m, { role: 'model', text: r.reply }])
    } catch (e) {
      setError(e.body?.hint || e.message || 'Chat failed')
      setMessages(m => [...m, { role: 'model', text: '', error: true }])
    } finally {
      setBusy(false)
    }
  }

  if (enabled === null) {
    return <div className="panel p-5 text-ink-mut text-[13px]">Checking assistant…</div>
  }
  if (!enabled) {
    return (
      <div className="panel p-6">
        <div className="flex items-center gap-2 text-ink">
          <AlertCircle className="w-4 h-4 text-medium" />
          <div className="text-[14px]">Safety assistant is offline</div>
        </div>
        <div className="mt-2 text-[12.5px] text-ink-mut leading-relaxed">
          Set <code className="font-mono text-ink">GEMINI_API_KEY</code> in <code className="font-mono text-ink">server/.env</code> and
          restart the backend to enable the Gemini-powered safety chat.
        </div>
      </div>
    )
  }

  return (
    <div className="panel flex flex-col h-[560px]">
      <div className="px-5 py-3.5 border-b border-hair flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 grid place-items-center rounded-[3px] bg-graphite border border-hair">
            <Sparkles className="w-3.5 h-3.5 text-high" />
          </div>
          <div>
            <div className="text-[13.5px] text-ink">Safety assistant</div>
            <div className="font-mono text-[10.5px] text-ink-mut tracking-wider uppercase">
              {model || 'gemini-2.0-flash'}
            </div>
          </div>
        </div>
        <div className="font-mono text-[10px] text-ink-mut tracking-widest uppercase">
          Not for life-threatening emergencies · Dial 112
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="text-[13px] text-ink-mut leading-relaxed">
              Describe what is happening. I will give you the first safe action.
              Short questions work best.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STARTERS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => send(s)}
                  className="text-left text-[12.5px] text-ink hover:text-high border border-hair rounded-[3px] px-3 py-2 bg-graphite/40 hover:border-high transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-[4px] px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-high/15 text-ink border border-high/40'
                  : m.error
                    ? 'bg-critical/10 text-critical border border-critical/40'
                    : 'bg-graphite text-ink border border-hair'
              }`}
            >
              {m.error ? 'Assistant failed to respond. Try again.' : m.text}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex justify-start">
            <div className="bg-graphite border border-hair rounded-[4px] px-3.5 py-2.5 text-[12.5px] text-ink-mut">
              <span className="inline-flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-high animate-pulse" />
                <span className="w-1.5 h-1.5 rounded-full bg-high animate-pulse" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-high animate-pulse" style={{ animationDelay: '300ms' }} />
              </span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="px-5 py-2 text-[12px] text-critical border-t border-critical/30 bg-critical/5">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => { e.preventDefault(); send() }}
        className="px-4 py-3 border-t border-hair flex items-center gap-2"
      >
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Describe the situation…"
          className="flex-1 bg-graphite border border-hair rounded-[3px] px-3 py-2.5 text-[13.5px] text-ink placeholder:text-ink-mut focus:border-high focus:outline-none"
          disabled={busy}
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="btn-primary !h-10 !px-3.5 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  )
}
