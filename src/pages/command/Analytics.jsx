import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
  LineChart, Line, CartesianGrid,
} from 'recharts'
import { analyticsApi } from '../../services/incidentsApi.js'

const SEV_COLOUR = { critical: '#D94B45', high: '#E77B45', medium: '#D8A54A', low: '#8A9B8F', unknown: '#7A7670' }
const CAT_COLOUR = { flood: '#4F7CAC', fire: '#D94B45', landslide: '#B07D4E', earthquake: '#D8A54A', collapse: '#9179A8', road: '#8A9B8F', other: '#7A7670' }

const TOOLTIP = {
  background: '#1C1F23', border: '1px solid rgba(244,242,237,0.14)', borderRadius: 3,
  fontSize: 12, color: '#F4F2ED',
}

export default function Analytics() {
  const [ov, setOv] = useState(null)
  const [byType, setByType] = useState([])
  const [bySev, setBySev] = useState([])
  const [trend, setTrend] = useState([])
  const [rt, setRt] = useState([])

  useEffect(() => {
    analyticsApi.overview().then(setOv).catch(() => {})
    analyticsApi.byType().then(d => setByType(d.rows || [])).catch(() => {})
    analyticsApi.bySeverity().then(d => setBySev(d.rows || [])).catch(() => {})
    analyticsApi.trend(14).then(d => setTrend(d.rows || [])).catch(() => {})
    analyticsApi.responseTimes(14).then(d => setRt(d.rows || [])).catch(() => {})
  }, [])

  const resolvedVsOpen = [
    { name: 'Resolved', value: ov?.status?.resolved || 0, fill: '#579875' },
    { name: 'Open',     value: (ov?.total || 0) - (ov?.status?.resolved || 0), fill: '#E77B45' },
  ]

  return (
    <div className="p-5 md:p-6 lg:p-8 space-y-6">
      <div>
        <div className="flex items-center gap-3 label text-ink-mut mb-3">
          <span className="w-6 h-px bg-high" /> File · 03 — Performance
        </div>
        <h1 className="text-[28px] md:text-[36px] tracking-display font-medium leading-[1.05]">
          Analytics<span className="text-high">.</span>
        </h1>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Volume · last 14 days" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trend} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="rgba(244,242,237,0.06)" strokeDasharray="2 2" />
              <XAxis dataKey="day" stroke="#7A7670" tick={{ fontSize: 10 }} tickFormatter={d => d.slice(5)} />
              <YAxis stroke="#7A7670" tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP} />
              <Line type="monotone" dataKey="count" stroke="#E77B45" strokeWidth={1.8} dot={{ r: 2.5, fill: '#E77B45' }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Resolved vs open">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={resolvedVsOpen} dataKey="value" innerRadius={56} outerRadius={84} paddingAngle={3}>
                {resolvedVsOpen.map((d, i) => <Cell key={i} fill={d.fill} stroke="none" />)}
              </Pie>
              <Tooltip contentStyle={TOOLTIP} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex items-center justify-center gap-4 mt-2 text-[11px] text-ink-mut">
            {resolvedVsOpen.map(d => (
              <span key={d.name} className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ background: d.fill }} />{d.name} · {d.value}
              </span>
            ))}
          </div>
        </Card>

        <Card title="By category">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byType} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="rgba(244,242,237,0.06)" strokeDasharray="2 2" />
              <XAxis dataKey="type" stroke="#7A7670" tick={{ fontSize: 10 }} />
              <YAxis stroke="#7A7670" tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP} cursor={{ fill: 'rgba(244,242,237,0.04)' }} />
              <Bar dataKey="count" radius={[2,2,0,0]}>
                {byType.map((d, i) => <Cell key={i} fill={CAT_COLOUR[d.type] || '#8A9B8F'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="By severity">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={bySev} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="rgba(244,242,237,0.06)" strokeDasharray="2 2" />
              <XAxis type="number" stroke="#7A7670" tick={{ fontSize: 10 }} allowDecimals={false} />
              <YAxis dataKey="severity" type="category" stroke="#7A7670" tick={{ fontSize: 10 }} width={70} />
              <Tooltip contentStyle={TOOLTIP} cursor={{ fill: 'rgba(244,242,237,0.04)' }} />
              <Bar dataKey="count" radius={[0,2,2,0]}>
                {bySev.map((d, i) => <Cell key={i} fill={SEV_COLOUR[d.severity] || '#7A7670'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Avg response · minutes">
          {rt.length === 0
            ? <div className="h-[240px] grid place-items-center coord">No resolved incidents in the window yet.</div>
            : (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={rt} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(244,242,237,0.06)" strokeDasharray="2 2" />
                  <XAxis dataKey="day" stroke="#7A7670" tick={{ fontSize: 10 }} tickFormatter={d => d.slice(5)} />
                  <YAxis stroke="#7A7670" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP} />
                  <Line type="monotone" dataKey="avgMin" stroke="#579875" strokeWidth={1.8} dot={{ r: 2.5, fill: '#579875' }} />
                </LineChart>
              </ResponsiveContainer>
            )}
        </Card>
      </div>
    </div>
  )
}

function Card({ title, children, className = '' }) {
  return (
    <div className={`panel p-5 ${className}`}>
      <div className="label text-ink-faint mb-3">{title}</div>
      {children}
    </div>
  )
}
