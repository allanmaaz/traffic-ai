/**
 * EfficiencyMeter — radial gauge showing efficiency gain vs fixed timer.
 * Uses SVG arc drawing for a premium gauge look.
 */

const SIZE = 160
const R    = 60
const STROKE = 10
const CX = SIZE / 2
const CY = SIZE / 2

// Arc from -210° to +30° (240° total sweep)
const START_ANGLE = -210
const SWEEP       = 240

function polarToXY(angle, r) {
  const rad = (angle * Math.PI) / 180
  return {
    x: CX + r * Math.cos(rad),
    y: CY + r * Math.sin(rad),
  }
}

function describeArc(startAngle, endAngle, r) {
  const s = polarToXY(startAngle, r)
  const e = polarToXY(endAngle, r)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`
}

export default function EfficiencyMeter({ value = 0, maxVal = 80 }) {
  const pct       = Math.min(1, value / maxVal)
  const fillAngle = START_ANGLE + SWEEP * pct
  const endAngle  = START_ANGLE + SWEEP

  // Colour interpolation: green at high efficiency, orange at low
  const hue   = 120 * pct   // 0 = red, 120 = green
  const color = `hsl(${hue}, 80%, 55%)`

  return (
    <div className="glass-card fade-up fade-up-2" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '8px' }}>
        Efficiency vs Fixed Timer
      </div>

      <svg width={SIZE} height={SIZE} style={{ overflow: 'visible' }}>
        {/* Track arc */}
        <path
          d={describeArc(START_ANGLE, endAngle, R)}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={STROKE}
          strokeLinecap="round"
        />
        {/* Fill arc */}
        {pct > 0 && (
          <path
            d={describeArc(START_ANGLE, fillAngle, R)}
            fill="none"
            stroke={color}
            strokeWidth={STROKE}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${color})`, transition: 'd 0.6s ease' }}
          />
        )}

        {/* Centre value */}
        <text x={CX} y={CY - 4} textAnchor="middle"
          fontSize={26} fontWeight={800} fontFamily="Inter, sans-serif"
          fill={color}>
          {value > 0 ? `+${value.toFixed(0)}` : '0'}
        </text>
        <text x={CX} y={CY + 16} textAnchor="middle"
          fontSize={11} fontFamily="Inter, sans-serif"
          fill="rgba(255,255,255,0.35)">
          % saved
        </text>

        {/* Min/Max labels */}
        <text x={polarToXY(START_ANGLE, R + 18).x} y={polarToXY(START_ANGLE, R + 18).y}
          textAnchor="middle" fontSize={9} fontFamily="JetBrains Mono, monospace"
          fill="rgba(255,255,255,0.25)">
          0
        </text>
        <text x={polarToXY(endAngle, R + 18).x} y={polarToXY(endAngle, R + 18).y}
          textAnchor="middle" fontSize={9} fontFamily="JetBrains Mono, monospace"
          fill="rgba(255,255,255,0.25)">
          {maxVal}%
        </text>
      </svg>

      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', textAlign: 'center', lineHeight: 1.5 }}>
        Time saved compared to<br />30-second fixed timer
      </div>
    </div>
  )
}
