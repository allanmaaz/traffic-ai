import { useState } from 'react'
import { useTrafficSocket } from './hooks/useTrafficSocket'
import ConnectionStatus from './components/ConnectionStatus'
import StatsBar from './components/StatsBar'
import SignalPanel from './components/SignalPanel'
import IntersectionMap from './components/IntersectionMap'
import DensityChart from './components/DensityChart'
import ScenarioSelector from './components/ScenarioSelector'
import EventLog from './components/EventLog'
import EfficiencyMeter from './components/EfficiencyMeter'
import CameraView from './components/CameraView'

export default function App() {
  const { data, connected, error } = useTrafficSocket()
  const [scenario, setScenario] = useState('rush_hour')
  const [viewMode, setViewMode] = useState('map') // 'map' | 'camera'

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      {/* Ambient glow */}
      <div className="hero-glow" />

      {/* ── Header ──────────────────────────────────────────── */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 100,
        borderBottom: '1px solid var(--color-border)',
        background: 'rgba(8,12,20,0.85)',
        backdropFilter: 'blur(24px)',
        padding: '0 32px',
        height: '64px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '36px', height: '36px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '18px', boxShadow: '0 0 20px rgba(59,130,246,0.3)',
          }}>
            🚦
          </div>
          <div>
            <div style={{ fontSize: '16px', fontWeight: 700, letterSpacing: '-0.02em' }}>
              Traffic<span style={{ color: 'var(--accent-light)' }}>AI</span>
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Smart Signal Optimizer
            </div>
          </div>
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Mode badges */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{
              padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 600,
              background: 'rgba(99,179,237,0.1)', border: '1px solid rgba(99,179,237,0.2)',
              color: 'var(--accent-light)', letterSpacing: '0.05em', textTransform: 'uppercase',
            }}>
              🧪 Simulation
            </div>

            <button
              onClick={() => {
                const newState = !data?.manual_mode
                fetch('/api/manual/toggle', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ enabled: newState }),
                })
              }}
              className={`btn ${data?.manual_mode ? 'btn-active' : 'btn-ghost'}`}
              style={{
                padding: '4px 12px', borderRadius: '20px', fontSize: '11px',
                borderColor: data?.manual_mode ? 'var(--red)' : 'var(--color-border)',
                color: data?.manual_mode ? 'var(--red)' : 'var(--text-secondary)',
              }}
            >
              {data?.manual_mode ? '🚨 Manual Mode' : '🧠 AI Mode'}
            </button>
          </div>

          <ConnectionStatus connected={connected} error={error} />

          {/* Timestamp */}
          {data && (
            <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {new Date(data.timestamp * 1000).toLocaleTimeString()}
            </div>
          )}
        </div>
      </header>

      {/* ── Main layout ─────────────────────────────────────── */}
      <main style={{ maxWidth: '1400px', margin: '0 auto', padding: '28px 32px' }}>

        {/* Manual Warning Banner */}
        {data?.manual_mode && (
          <div className="fade-up" style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '12px', padding: '12px 24px', marginBottom: '24px',
            display: 'flex', alignItems: 'center', gap: '16px',
            boxShadow: '0 0 40px rgba(239, 68, 68, 0.1)',
          }}>
            <div style={{ fontSize: '24px' }}>🚨</div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--red)' }}>SYSTEM MALFUNCTION - MANUAL OVERRIDE ACTIVE</div>
              <div style={{ fontSize: '12px', color: 'rgba(239, 68, 68, 0.8)' }}>Automatic signal cycles are suspended. Operator must manually force lane switches.</div>
            </div>
            <div className="spinner" style={{ marginLeft: 'auto', borderColor: 'var(--red)', borderTopColor: 'transparent' }} />
          </div>
        )}

        {/* Emergency Preemption Banner */}
        {data?.scenario === 'emergency' && !data?.manual_mode && (
          <div className="fade-up" style={{
            background: 'rgba(56, 189, 248, 0.15)', // bright cyan/blue for emergency vehicles
            border: '1px solid rgba(56, 189, 248, 0.4)',
            borderRadius: '12px', padding: '12px 24px', marginBottom: '24px',
            display: 'flex', alignItems: 'center', gap: '16px',
            boxShadow: '0 0 40px rgba(56, 189, 248, 0.15)',
          }}>
            <div style={{ fontSize: '28px', animation: 'pulse 1s infinite' }}>🚑</div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#38bdf8' }}>EMERGENCY PREEMPTION ACTIVE — GREEN CORRIDOR</div>
              <div style={{ fontSize: '12px', color: 'rgba(56, 189, 248, 0.9)' }}>V2X priority request received. South lane forced to GREEN. Normal clearing sequence applies.</div>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
              <div className="signal-yellow" style={{ width: 12, height: 12, borderRadius: 6, animation: 'pulse 0.5s infinite alternate' }} />
              <div className="signal-yellow" style={{ width: 12, height: 12, borderRadius: 6, animation: 'pulse 0.5s infinite alternate-reverse' }} />
            </div>
          </div>
        )}

        {/* Stats ribbon */}
        <StatsBar data={data} />

        {/* ── Primary grid: Intersection | Signal Panel ────── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '20px',
          marginBottom: '20px',
        }}>
          {/* Left: intersection map OR camera view */}
          <div style={{ position: 'relative' }}>
            <div style={{
              position: 'absolute', top: '12px', right: '12px', zIndex: 10,
              display: 'flex', gap: '8px',
            }}>
              <button
                onClick={() => setViewMode('map')}
                className={`btn ${viewMode === 'map' ? 'btn-active' : 'btn-ghost'}`}
                style={{ padding: '4px 10px', fontSize: '10px' }}
              >
                🗺 Map
              </button>
              <button
                onClick={() => setViewMode('camera')}
                className={`btn ${viewMode === 'camera' ? 'btn-active' : 'btn-ghost'}`}
                style={{ padding: '4px 10px', fontSize: '10px' }}
              >
                📷 Camera
              </button>
            </div>

            {viewMode === 'map' ? (
              <IntersectionMap data={data} />
            ) : (
              <CameraView mode={data?.mode ?? 'simulation'} />
            )}
          </div>

          {/* Right: 4-lane signal cards */}
          <div>
            <div style={{
              fontSize: '11px', color: 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: '0.1em',
              marginBottom: '14px',
            }}>
              Lane Signal Status
            </div>
            <SignalPanel data={data} />
          </div>
        </div>

        {/* ── Density chart ─────────────────────────────────── */}
        <div style={{ marginBottom: '20px' }}>
          <DensityChart data={data} />
        </div>

        {/* ── Efficiency & Events ─────────────────────────── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '320px 1fr',
          gap: '20px',
          marginBottom: '20px',
        }}>
          <EfficiencyMeter value={data?.efficiency_gain ?? 0} />
          <EventLog data={data} />
        </div>

        {/* ── Scenario selector ─────────────────────────────── */}
        <ScenarioSelector current={scenario} onSelect={setScenario} />

        {/* ── Footer explainer ──────────────────────────────── */}
        <div style={{
          marginTop: '32px', padding: '20px 24px',
          borderRadius: '12px',
          background: 'rgba(59,130,246,0.05)',
          border: '1px solid rgba(59,130,246,0.1)',
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px',
        }}>
          {[
            {
              icon: '🧠', title: 'Density-Based Decisions',
              desc: 'The AI brain scores each lane every 500ms based on vehicle count + wait time, always routing green to the highest-priority lane.',
            },
            {
              icon: '👻', title: 'Ghost Congestion Eliminated',
              desc: 'Traditional fixed timers give green to empty roads. Our engine never wastes a green phase — it\'s demand-driven, not clock-driven.',
            },
            {
              icon: '⚡', title: 'Starvation Safe',
              desc: 'Wait-time bonuses ensure no lane sits red indefinitely. Priority grows the longer a lane waits, guaranteeing fairness.',
            },
          ].map(({ icon, title, desc }) => (
            <div key={title}>
              <div style={{ fontSize: '22px', marginBottom: '8px' }}>{icon}</div>
              <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-primary)' }}>{title}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.6 }}>{desc}</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
