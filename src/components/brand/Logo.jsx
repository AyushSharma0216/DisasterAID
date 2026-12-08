import { Link } from 'react-router-dom'

export default function Logo({ compact = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group">
      <span className="inline-grid place-items-center w-7 h-7 rounded-[3px] bg-base border border-hairStrong overflow-hidden">
        <svg viewBox="0 0 32 32" className="w-5 h-5">
          <defs>
            <linearGradient id="lg" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#E77B45"/>
              <stop offset="1" stopColor="#D94B45"/>
            </linearGradient>
          </defs>
          <g stroke="url(#lg)" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 20 L12 10 L18 16 L25 6"/>
            <circle cx="12" cy="10" r="1.8" fill="#E77B45" stroke="none"/>
            <circle cx="18" cy="16" r="1.8" fill="#D8A54A" stroke="none"/>
            <circle cx="25" cy="6"  r="1.8" fill="#D94B45" stroke="none"/>
          </g>
          <path d="M5 26 L27 26" stroke="rgba(244,242,237,0.35)" strokeWidth="1"/>
        </svg>
      </span>
      {!compact && (
        <span className="text-[14px] tracking-[-0.01em] text-ink">
          DisasterAid <span className="text-high font-medium">AI</span>
        </span>
      )}
    </Link>
  )
}
