// Shared loading / empty / error atoms. Keep them visual-system consistent.
import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react'

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-elev/60 rounded-[2px] ${className}`} />
}

export function RowSkeleton() {
  return (
    <div className="panel-tight p-3 flex items-center gap-3">
      <Skeleton className="w-9 h-9 rounded-[3px]" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-2.5 w-1/3" />
      </div>
      <Skeleton className="h-4 w-14" />
    </div>
  )
}

export function Loading({ label = 'Loading…', className = '' }) {
  return (
    <div className={`py-10 text-center text-ink-mut inline-flex items-center gap-2 justify-center w-full ${className}`}>
      <Loader2 className="w-4 h-4 animate-spin" /> {label}
    </div>
  )
}

export function Empty({ title = 'Nothing yet.', body, Icon = Inbox, action, className = '' }) {
  return (
    <div className={`py-12 px-4 text-center ${className}`}>
      <div className="inline-grid place-items-center w-10 h-10 rounded-[3px] border border-hair bg-elev/40 text-ink-faint mb-4">
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-[14px] text-ink">{title}</div>
      {body && <div className="mt-1 text-[12.5px] text-ink-mut max-w-xs mx-auto leading-relaxed">{body}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorBanner({ message = 'Something went wrong.', hint, onRetry, className = '' }) {
  return (
    <div className={`panel p-4 border-critical/40 bg-critical/[0.06] flex items-start gap-3 ${className}`}>
      <AlertTriangle className="w-4 h-4 text-critical mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] text-ink">{message}</div>
        {hint && <div className="mt-0.5 text-[12px] text-ink-mut">{hint}</div>}
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn-ghost !h-8 !px-3 !text-[12px]">
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      )}
    </div>
  )
}
