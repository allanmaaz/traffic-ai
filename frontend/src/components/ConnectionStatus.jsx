/**
 * ConnectionStatus — top-right badge showing WebSocket state.
 */
export default function ConnectionStatus({ connected, error }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '6px 14px',
      borderRadius: '20px',
      background: connected
        ? 'rgba(34,197,94,0.12)'
        : 'rgba(239,68,68,0.12)',
      border: `1px solid ${connected ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
      fontSize: '12px',
      fontWeight: 500,
      color: connected ? 'var(--green)' : 'var(--red)',
      letterSpacing: '0.02em',
    }}>
      {/* Animated dot */}
      <span style={{
        width: '7px', height: '7px',
        borderRadius: '50%',
        background: connected ? 'var(--green)' : 'var(--red)',
        display: 'inline-block',
        animation: connected ? 'pulse-green 2s ease-in-out infinite' : 'none',
      }} />
      {connected ? 'LIVE' : error ? 'ERROR' : 'CONNECTING…'}
    </div>
  )
}
