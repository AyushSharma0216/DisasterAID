import { Wifi, WifiOff } from 'lucide-react'
import { useSocketStatus } from '../../services/socket.js'

export default function LiveIndicator({ className = '' }) {
  const live = useSocketStatus()
  return (
    <span
      className={`inline-flex items-center gap-2 h-6 pl-2 pr-3 border rounded-[2px] text-[11px] tracking-[0.06em] ${className}`}
      style={live
        ? { color: '#579875', borderColor: '#57987544', background: '#57987510' }
        : { color: '#7A7670', borderColor: '#7A767044', background: '#7A767010' }}
    >
      {live
        ? <span className="relative inline-block w-1.5 h-1.5 rounded-full bg-resolved">
            <span className="absolute inset-0 rounded-full animate-ping bg-resolved opacity-60" />
          </span>
        : <WifiOff className="w-3 h-3" />
      }
      {live ? 'Live' : 'Offline'}
    </span>
  )
}
