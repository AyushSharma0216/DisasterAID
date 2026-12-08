// Signature divider between sections. Mimics a surveyor's rule with three ticks.
export default function HorizonRule({ label }) {
  return (
    <div className="relative mx-auto max-w-[1440px] px-6 lg:px-10 py-10">
      <div className="relative h-5">
        <div className="absolute left-0 right-0 top-1/2 h-px bg-hair" />
        <div className="absolute left-1/4 top-1/2 -translate-y-1/2 w-px h-2 bg-hairStrong" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-px h-3 bg-high" />
        <div className="absolute left-3/4 top-1/2 -translate-y-1/2 w-px h-2 bg-hairStrong" />
        {label && (
          <div className="absolute left-1/2 -translate-x-1/2 -top-1 text-ink-faint mono bg-base px-3">
            {label}
          </div>
        )}
      </div>
    </div>
  )
}
