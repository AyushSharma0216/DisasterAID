import Logo from '../../components/brand/Logo.jsx'
import CoordinateLabel from '../../components/common/CoordinateLabel.jsx'
import StatusPill from '../../components/common/StatusPill.jsx'

export default function AuthShell({ title, kicker, children, aside }) {
  return (
    <div className="min-h-screen bg-base grid lg:grid-cols-[1fr_520px]">
      {/* LEFT · signal panel */}
      <div className="relative hidden lg:flex flex-col overflow-hidden bg-topo border-r border-hair">
        <div className="absolute inset-0 pointer-events-none">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
            <defs>
              <pattern id="g-auth" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(244,242,237,0.05)" strokeWidth="0.1"/>
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#g-auth)"/>
            <g fill="none" stroke="rgba(244,242,237,0.09)" strokeWidth="0.15">
              <path d="M-5 60 C 20 50, 35 70, 55 60 S 90 55, 110 65"/>
              <path d="M-5 68 C 20 58, 35 78, 55 68 S 90 63, 110 73"/>
              <path d="M-5 50 C 25 40, 40 60, 60 50 S 95 45, 115 55"/>
              <path d="M-5 42 C 25 32, 40 52, 60 42 S 95 37, 115 47"/>
            </g>
            {/* floating markers */}
            <circle cx="22" cy="55" r="0.8" fill="#D94B45"/>
            <circle cx="55" cy="45" r="0.8" fill="#E77B45"/>
            <circle cx="72" cy="62" r="0.8" fill="#D8A54A"/>
            <circle cx="35" cy="28" r="0.8" fill="#8A9B8F"/>
          </svg>
        </div>

        <div className="relative z-10 flex flex-col h-full p-10">
          <Logo />
          <div className="mt-auto">
            <div className="label text-ink-faint mb-3">Operations network</div>
            <h1 className="text-[48px] leading-[1.02] font-medium tracking-display max-w-[16ch]">
              The shared picture of every active incident.
            </h1>
            <p className="mt-5 text-ink-mut max-w-md leading-relaxed">
              Citizens report. The platform classifies, groups and ranks. Dispatchers decide. Teams respond.
            </p>
            {aside}
          </div>

          <div className="mt-10 flex items-center justify-between">
            <CoordinateLabel lat={19.0760} lng={72.8777} label="MUMBAI · MH-07" />
            <StatusPill tone="resolved">Secure channel</StatusPill>
          </div>
        </div>
      </div>

      {/* RIGHT · auth panel */}
      <div className="relative flex items-center justify-center p-6 lg:p-10">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden mb-8"><Logo /></div>
          {kicker && (
            <div className="flex items-center gap-3 label text-ink-mut mb-5">
              <span className="w-8 h-px bg-high" />
              {kicker}
            </div>
          )}
          <h2 className="text-[30px] md:text-[36px] tracking-display leading-[1.05] font-medium">{title}</h2>
          {children}
        </div>
      </div>
    </div>
  )
}
