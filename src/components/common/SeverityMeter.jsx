// A 4-notch meter used instead of plain badges where space allows.
const LEVELS = ['low', 'medium', 'high', 'critical']
const TONES = {
  low: '#8A9B8F', medium: '#D8A54A', high: '#E77B45', critical: '#D94B45',
}

export default function SeverityMeter({ level = 'medium', showLabel = true, className = '' }) {
  const idx = LEVELS.indexOf(level)
  const tone = TONES[level] || TONES.medium
  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <div className="flex items-center gap-[2px]">
        {LEVELS.map((l, i) => {
          const on = i <= idx
          return (
            <span
              key={l}
              className="block w-[6px] h-[12px] rounded-[1px]"
              style={{ background: on ? tone : 'rgba(244,242,237,0.12)' }}
            />
          )
        })}
      </div>
      {showLabel && (
        <span className="font-mono text-[10.5px] tracking-[0.18em] uppercase" style={{ color: tone }}>
          {level}
        </span>
      )}
    </div>
  )
}
