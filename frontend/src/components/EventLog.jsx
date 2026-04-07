import { useState, useEffect, useRef } from 'react'

const SIGNAL_CLR = { GREEN: 'var(--green)', YELLOW: 'var(--yellow)', RED: 'var(--red)' }
const LANE_CLR   = { N: '#22c55e', S: '#3b82f6', E: '#f59e0b', W: '#ec4899' }
const MAX_EVENTS = 40

function formatTime(ts) {
  return new Date(ts * 1000).toLocaleTimeString('en-US', {
    hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

export default function EventLog({ data }) {
  const [events, setEvents] = useState([])
  const prevActiveRef = useRef(null)
  const prevCycleRef  = useRef(null)
  const listRef       = useRef(null)

  useEffect(() => {
    if (!data) return

    const newEntries = []

    // Detect lane switch (new GREEN)
    if (
      prevCycleRef.current !== null &&
      data.cycle_count !== prevCycleRef.current &&
      data.active_lane !== prevActiveRef.current
    ) {
      const lane = data.lanes[data.active_lane]
      newEntries.push({
        id: `${data.timestamp}-switch`,
        time: data.timestamp,
        type: 'switch',
        icon: '🟢',
        message: `GREEN → ${lane?.label} (${data.active_lane})`,
        detail: `${lane?.vehicle_count} vehicles · ${lane?.green_timer?.toFixed(0)}s allocated`,
        lane: data.active_lane,
        color: LANE_CLR[data.active_lane],
      })
    }

    // Detect high-density spike (> 16 vehicles on any lane)
    Object.entries(data.lanes).forEach(([laneId, lane]) => {
      if (lane.vehicle_count >= 16) {
        const key = `spike-${laneId}-${Math.floor(data.timestamp / 3)}`
        setEvents(prev => {
          if (prev.some(e => e.id === key)) return prev
          return prev
        })
        newEntries.push({
          id: key,
          time: data.timestamp,
          type: 'spike',
          icon: '🚨',
          message: `High density — ${lane.label}`,
          detail: `${lane.vehicle_count} vehicles detected`,
          lane: laneId,
          color: LANE_CLR[laneId],
        })
      }
    })

    prevActiveRef.current = data.active_lane
    prevCycleRef.current  = data.cycle_count

    if (newEntries.length === 0) return

    setEvents(prev => {
      const merged = [...newEntries, ...prev]
      const seen   = new Set()
      const deduped = merged.filter(e => {
        if (seen.has(e.id)) return false
        seen.add(e.id)
        return true
      })
      return deduped.slice(0, MAX_EVENTS)
    })
  }, [data?.cycle_count, data?.active_lane])

  // Auto-scroll to top on new entry
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0
  }, [events.length])

  return (
    <div className="glass-card fade-up fade-up-5" style={{ padding: '24px', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '2px' }}>Decision Log</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Real-time signal decisions by the AI brain</div>
        </div>
        <div style={{
          padding: '4px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: 600,
          background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)',
          color: 'var(--green)', letterSpacing: '0.06em',
        }}>
          {events.length} events
        </div>
      </div>

      {/* Event list */}
      <div
        ref={listRef}
        style={{
          flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column',
          gap: '8px', maxHeight: '320px',
        }}
      >
        {events.length === 0 ? (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: '100px', color: 'var(--text-muted)', fontSize: '12px', gap: '8px',
          }}>
            <div className="spinner" /> Waiting for first signal switch…
          </div>
        ) : (
          events.map((evt, i) => (
            <div
              key={evt.id}
              style={{
                display: 'flex', gap: '12px', alignItems: 'flex-start',
                padding: '10px 12px',
                borderRadius: '10px',
                background: i === 0 ? `rgba(${evt.type === 'switch' ? '34,197,94' : '239,68,68'},0.06)` : 'rgba(255,255,255,0.02)',
                border: `1px solid ${i === 0 ? `${evt.color}33` : 'var(--color-border)'}`,
                transition: 'all 0.3s ease',
                opacity: 1 - i * 0.025,
              }}
            >
              <span style={{ fontSize: '16px', flexShrink: 0, marginTop: '1px' }}>{evt.icon}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '2px' }}>
                  <span style={{
                    fontSize: '12px', fontWeight: 600,
                    color: evt.type === 'switch' ? evt.color : 'var(--red)',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {evt.message}
                  </span>
                  <span className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)', flexShrink: 0 }}>
                    {formatTime(evt.time)}
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{evt.detail}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
