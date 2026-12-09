import { Siren } from 'lucide-react'

/** Compact badge shown only on incidents that came in via one-tap SOS. */
export default function SosBadge({ submittedVia, size = 'sm', label = true }) {
  if (submittedVia !== 'sos') return null
  const dims = size === 'xs'
    ? 'px-1.5 py-0.5 text-[9.5px]'
    : 'px-2 py-0.5 text-[10.5px]'
  const icon = size === 'xs' ? 'w-2.5 h-2.5' : 'w-3 h-3'
  return (
    <span className={`inline-flex items-center gap-1 ${dims} font-mono tracking-widest uppercase bg-critical/15 border border-critical/50 text-critical rounded-[2px] animate-pulse`}>
      <Siren className={icon} /> {label && 'SOS'}
    </span>
  )
}
