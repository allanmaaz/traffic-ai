/**
 * SignalPanel — 4 lane status cards arranged in a grid.
 * Each card shows signal colour, vehicle count, priority score,
 * and a density bar with animated fill.
 */

const SIGNAL_COLORS = {
  GREEN:  { bg: 'rgba(34,197,94,0.1)',  border: 'rgba(34,197,94,0.4)',  text: 'var(--green)' },
  YELLOW: { bg: 'rgba(234,179,8,0.1)', border: 'rgba(234,179,8,0.4)', text: 'var(--yellow)' },
  RED:    { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)', text: 'var(--red)' },
}

const SIGNAL_ICONS = { GREEN: '🟢', YELLOW: '🟡', RED: '🔴' }

const MAX_VEHICLES = 20

function LightDot({ signal }) {
  const lights = ['RED', 'YELLOW', 'GREEN']
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'center' }}>
      {lights.map((l) => (
        <div key={l} style={{
          width: '14px', height: '14px',
          borderRadius: '50%',
        }} className={signal === l ? `signal-${l.toLowerCase()}` : 'signal-off'} />
      ))}
    </div>
  )
}

function CarIcons({ count }) {
  const visible = Math.min(count, 10)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', minHeight: '24px' }}>
      {Array.from({ length: visible }).map((_, i) => (
        <span key={i} className="car-icon" style={{ fontSize: '12px', animationDelay: `${i * 30}ms` }}>🚗</span>
      ))}
      {count > 10 && (
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', alignSelf: 'center' }}>+{count - 10}</span>
      )}
    </div>
  )
}

function LaneCard({ lane, isActive, isManual, onForce }) {
  const colors = SIGNAL_COLORS[lane.signal] ?? SIGNAL_COLORS.RED

  return (
    <div style={{
      padding: '20px',
      borderRadius: '16px',
      background: colors.bg,
      border: `1px solid ${isActive ? colors.border : 'var(--color-border)'}`,
      transition: 'all 0.4s cubic-bezier(0.4,0,0.2,1)',
      boxShadow: isActive
        ? `0 0 30px ${colors.border}`
        : 'none',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Active indicator stripe */}
      {isActive && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
          background: colors.text,
          borderRadius: '16px 16px 0 0',
        }} />
      )}

      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
            {lane.lane_id} — {lane.label}
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: colors.text, lineHeight: 1 }}>
            {lane.vehicle_count}
            <span style={{ fontSize: '13px', fontWeight: 400, color: 'var(--text-muted)', marginLeft: '4px' }}>vehicles</span>
          </div>
        </div>
        <LightDot signal={lane.signal} />
      </div>

      {/* Car icons */}
      <CarIcons count={lane.vehicle_count} />

      {/* Density bar */}
      <div style={{ marginTop: '14px', marginBottom: '12px' }}>
        <div style={{ height: '6px', background: 'rgba(255,255,255,0.07)', borderRadius: '4px', overflow: 'hidden' }}>
          <div
            className="count-bar-fill"
            style={{
              height: '100%',
              width: `${Math.min(100, (lane.vehicle_count / MAX_VEHICLES) * 100)}%`,
              background: `linear-gradient(90deg, ${colors.text}, ${colors.text}88)`,
            }}
          />
        </div>
      </div>

      {/* Footer row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
        <span>Priority: <span className="mono" style={{ color: 'var(--text-secondary)' }}>{lane.priority_score?.toFixed(1)}</span></span>
        {lane.signal === 'GREEN' && (
          <span style={{ color: 'var(--green)' }}>⏱ {lane.green_timer?.toFixed(0)}s left</span>
        )}
        {lane.signal === 'RED' && lane.wait_time > 0 && (
          <span>Waiting: <span style={{ color: 'var(--red)' }}>{lane.wait_time?.toFixed(0)}s</span></span>
        )}
        {lane.signal === 'YELLOW' && (
          <span style={{ color: 'var(--yellow)' }}>⚠ Clearing…</span>
        )}
      </div>

      {/* Manual Force button */}
      {isManual && lane.signal === 'RED' && (
        <button
          onClick={() => onForce(lane.lane_id)}
          className="btn btn-primary"
          style={{
            width: '100%', marginTop: '16px', padding: '6px', fontSize: '10px',
            background: 'var(--red)', borderColor: 'var(--red)',
            boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
          }}
        >
          FORCE GREEN
        </button>
      )}
    </div>
  )
}

export default function SignalPanel({ data }) {
  if (!data) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
        {['N','S','E','W'].map(l => (
          <div key={l} className="glass-card" style={{ padding: '20px', minHeight: '160px', opacity: 0.4 }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{l} — Loading…</div>
          </div>
        ))}
      </div>
    )
  }

  const isManual = data.manual_mode

  const handleForce = async (laneId) => {
    try {
      await fetch('/api/manual/force', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lane: laneId }),
      })
    } catch (err) {
      console.error('Failed to force lane:', err)
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
      {Object.values(data.lanes).map((lane) => (
        <LaneCard
          key={lane.lane_id}
          lane={lane}
          isActive={lane.lane_id === data.active_lane}
          isManual={isManual}
          onForce={handleForce}
        />
      ))}
    </div>
  )
}
