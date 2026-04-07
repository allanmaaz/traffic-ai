/**
 * ScenarioSelector — bottom control panel for switching simulation scenarios.
 */

const SCENARIOS = [
  { id: 'rush_hour',       label: '🌅 Rush Hour',       desc: 'Heavy asymmetric traffic' },
  { id: 'ghost_congestion', label: '👻 Ghost Congestion', desc: 'Classic fixed-timer failure' },
  { id: 'balanced',        label: '⚖️ Balanced',         desc: 'Uniform traffic flow' },
  { id: 'night',           label: '🌙 Night Mode',       desc: 'Sparse late-night traffic' },
  { id: 'emergency',       label: '🚨 Emergency Act',    desc: 'Ambulance Preemption (South)' },
]

export default function ScenarioSelector({ current, onSelect }) {
  const handleChange = async (scenarioId) => {
    try {
      await fetch('/api/scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario: scenarioId }),
      })
      onSelect?.(scenarioId)
    } catch (err) {
      console.error('Failed to change scenario:', err)
    }
  }

  return (
    <div className="glass-card fade-up fade-up-5" style={{ padding: '24px' }}>
      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        Simulation Scenarios
      </div>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        {SCENARIOS.map((s) => {
          const isActive = current === s.id
          return (
            <button
              key={s.id}
              onClick={() => handleChange(s.id)}
              className={`btn ${isActive ? 'btn-active' : 'btn-ghost'}`}
              style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '12px 16px', gap: '3px' }}
            >
              <span style={{ fontSize: '13px', fontWeight: 600 }}>{s.label}</span>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 400 }}>{s.desc}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
