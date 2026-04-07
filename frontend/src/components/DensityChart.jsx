import { useEffect, useRef, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts'

const LANE_COLORS = {
  N: '#22c55e',
  S: '#3b82f6',
  E: '#f59e0b',
  W: '#ec4899',
}

const MAX_HISTORY = 30  // keep last 30 ticks

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'rgba(13,20,32,0.95)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: '10px',
      padding: '10px 14px',
      fontSize: '12px',
    }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: '6px' }}>t={label}s</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color, marginBottom: '2px' }}>
          {p.dataKey}: <strong>{p.value}</strong> vehicles
        </p>
      ))}
    </div>
  )
}

export default function DensityChart({ data }) {
  const historyRef = useRef([])
  const tickRef    = useRef(0)
  const [history, setHistory] = useState([])

  useEffect(() => {
    if (!data) return
    tickRef.current += 1
    const entry = {
      tick: tickRef.current,
      N: data.lanes?.N?.vehicle_count ?? 0,
      S: data.lanes?.S?.vehicle_count ?? 0,
      E: data.lanes?.E?.vehicle_count ?? 0,
      W: data.lanes?.W?.vehicle_count ?? 0,
    }
    historyRef.current = [...historyRef.current.slice(-MAX_HISTORY + 1), entry]
    setHistory([...historyRef.current])
  }, [data])

  return (
    <div className="glass-card fade-up fade-up-4" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
            Vehicle Density — Real-time
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Live count per lane over the last {MAX_HISTORY} updates
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          {Object.entries(LANE_COLORS).map(([lane, color]) => (
            <div key={lane} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: 'var(--text-secondary)' }}>
              <div style={{ width: '10px', height: '3px', background: color, borderRadius: '2px' }} />
              {lane}
            </div>
          ))}
        </div>
      </div>

      {history.length === 0 ? (
        <div style={{ height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
          Waiting for data…
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={history} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              dataKey="tick"
              tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.3)', fontFamily: 'JetBrains Mono' }}
              axisLine={false} tickLine={false}
            />
            <YAxis
              domain={[0, 22]}
              tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.3)', fontFamily: 'JetBrains Mono' }}
              axisLine={false} tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            {Object.entries(LANE_COLORS).map(([lane, color]) => (
              <Line
                key={lane}
                type="monotone"
                dataKey={lane}
                stroke={color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: color }}
                isAnimationActive={false}
              />
            ))}
            {/* Active threshold reference */}
            <ReferenceLine y={5} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
