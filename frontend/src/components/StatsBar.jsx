/**
 * StatsBar — top statistics ribbon showing efficiency metrics.
 */
export default function StatsBar({ data }) {
  const stats = [
    {
      label: 'Efficiency Gain',
      value: data ? `+${data.efficiency_gain}%` : '—',
      subtext: 'vs fixed timer',
      color: 'var(--green)',
      icon: '⚡',
    },
    {
      label: 'Signal Cycles',
      value: data ? data.cycle_count : '—',
      subtext: 'since startup',
      color: 'var(--accent-light)',
      icon: '🔄',
    },
    {
      label: 'Active Lane',
      value: data ? data.lanes[data.active_lane]?.label ?? '—' : '—',
      subtext: 'currently green',
      color: 'var(--green)',
      icon: '🚦',
    },
    {
      label: 'Next Lane',
      value: data ? data.lanes[data.next_lane]?.label ?? '—' : '—',
      subtext: 'predicted next',
      color: 'var(--yellow)',
      icon: '⏭',
    },
    {
      label: 'Mode',
      value: data ? data.mode.toUpperCase() : '—',
      subtext: data?.scenario ?? '',
      color: data?.mode === 'camera' ? 'var(--accent-light)' : 'var(--text-secondary)',
      icon: data?.mode === 'camera' ? '📷' : '🧪',
    },
  ]

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(5, 1fr)',
      gap: '12px',
      marginBottom: '24px',
    }}>
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={`glass-card fade-up fade-up-${i + 1}`}
          style={{ padding: '16px 20px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '18px' }}>{s.icon}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {s.label}
            </span>
          </div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: s.color, lineHeight: 1, marginBottom: '4px' }}>
            {s.value}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{s.subtext}</div>
        </div>
      ))}
    </div>
  )
}
