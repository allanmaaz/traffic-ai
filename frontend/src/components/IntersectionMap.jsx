/**
 * IntersectionMap — SVG animated top-down view of the 4-way intersection.
 *
 * Shows:
 * - Road layout with lane markings
 * - 4 signal lights (one per direction)
 * - Animated vehicle dots that grow proportional to count
 * - Green-light glow effect on active lane
 */

const SIGNAL_COLORS = { GREEN: '#22c55e', YELLOW: '#eab308', RED: '#ef4444' }
const cx = 200, cy = 200  // SVG centre
const ROAD_W = 60          // road half-width

// Vehicle dot positions (one cluster per lane, off-centre from intersection)
const LANE_POS = {
  N: { x: cx - 18, y: cy - 100 },
  S: { x: cx + 18, y: cy + 100 },
  E: { x: cx + 100, y: cy - 18 },
  W: { x: cx - 100, y: cy + 18 },
}

// Traffic signal box positions
const SIGNAL_POS = {
  N: { x: cx - 45, y: cy - 55 },
  S: { x: cx + 30, y: cy + 40  },
  E: { x: cx + 35, y: cy - 45 },
  W: { x: cx - 55, y: cy + 30  },
}

function VehicleCluster({ lane, count, signal }) {
  const pos = LANE_POS[lane]
  const maxDots = Math.min(count, 6)
  const isMoving = signal === 'GREEN'

  const offsets = [
    [0,0],[14,0],[-14,0],[0,14],[7,-14],[-7,14]
  ]

  return (
    <g>
      {/* Glow halo when green */}
      {isMoving && (
        <circle
          cx={pos.x} cy={pos.y} r={24 + maxDots * 2}
          fill="rgba(34,197,94,0.08)"
          stroke="rgba(34,197,94,0.15)"
          strokeWidth={1}
        >
          <animate attributeName="r"
            values={`${22 + maxDots * 2};${28 + maxDots * 2};${22 + maxDots * 2}`}
            dur="2s" repeatCount="indefinite" />
        </circle>
      )}

      {/* Vehicle dots */}
      {Array.from({ length: maxDots }).map((_, i) => {
        const [ox, oy] = offsets[i] ?? [0, 0]
        const dotColor = isMoving ? '#22c55e' : '#ef4444'
        return (
          <g key={i}>
            <circle
              cx={pos.x + ox} cy={pos.y + oy}
              r={5}
              fill={dotColor}
              opacity={0.85}
            >
              {isMoving && (
                <animate attributeName="opacity"
                  values="0.85;1;0.85" dur="1.5s" repeatCount="indefinite"
                  begin={`${i * 0.2}s`} />
              )}
            </circle>
            {/* Small car rect */}
            <rect
              x={pos.x + ox - 3} y={pos.y + oy - 2}
              width={7} height={5}
              rx={1} fill="rgba(255,255,255,0.15)"
            />
          </g>
        )
      })}

      {/* Count label */}
      {count > 0 && (
        <text
          x={pos.x} y={pos.y + 22}
          textAnchor="middle" fontSize={10}
          fontFamily="JetBrains Mono, monospace"
          fill="rgba(255,255,255,0.6)"
        >
          {count}
        </text>
      )}
    </g>
  )
}

function SignalLight({ lane, signal }) {
  const pos = SIGNAL_POS[lane]
  const color = SIGNAL_COLORS[signal] ?? '#555'
  return (
    <g>
      {/* Signal housing */}
      <rect x={pos.x - 6} y={pos.y - 6} width={12} height={12} rx={2}
        fill="#1e293b" stroke="rgba(255,255,255,0.15)" strokeWidth={0.5} />
      {/* Signal dot */}
      <circle cx={pos.x} cy={pos.y} r={3.5} fill={color}>
        {signal === 'GREEN' && (
          <animate attributeName="opacity" values="1;0.6;1" dur="2s" repeatCount="indefinite" />
        )}
      </circle>
    </g>
  )
}

export default function IntersectionMap({ data }) {
  const lanes = data?.lanes ?? {}
  const activeLane = data?.active_lane ?? ''

  return (
    <div className="glass-card fade-up fade-up-3" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>
        Live Intersection View
      </div>

      <svg viewBox="0 0 400 400" width="100%" style={{ maxWidth: '380px' }}>
        {/* Defs */}
        <defs>
          <radialGradient id="roadCenter" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
        </defs>

        {/* Background */}
        <rect width={400} height={400} fill="#0a0f1a" />

        {/* Grid texture */}
        {Array.from({ length: 9 }).map((_, i) => (
          <g key={i}>
            <line x1={i * 50} y1={0} x2={i * 50} y2={400} stroke="rgba(255,255,255,0.03)" strokeWidth={1} />
            <line x1={0} y1={i * 50} x2={400} y2={i * 50} stroke="rgba(255,255,255,0.03)" strokeWidth={1} />
          </g>
        ))}

        {/* Road surfaces */}
        {/* N-S road */}
        <rect x={cx - ROAD_W / 2} y={0} width={ROAD_W} height={400} fill="#1a2236" />
        {/* E-W road */}
        <rect x={0} y={cy - ROAD_W / 2} width={400} height={ROAD_W} fill="#1a2236" />

        {/* Intersection box */}
        <rect x={cx - ROAD_W / 2} y={cy - ROAD_W / 2} width={ROAD_W} height={ROAD_W}
          fill="url(#roadCenter)" />

        {/* Lane centre dashed lines */}
        {/* Vertical */}
        <line x1={cx} y1={0} x2={cx} y2={cy - ROAD_W / 2}
          stroke="rgba(255,255,255,0.15)" strokeWidth={1.5} strokeDasharray="10 8" />
        <line x1={cx} y1={cy + ROAD_W / 2} x2={cx} y2={400}
          stroke="rgba(255,255,255,0.15)" strokeWidth={1.5} strokeDasharray="10 8" />
        {/* Horizontal */}
        <line x1={0} y1={cy} x2={cx - ROAD_W / 2} y2={cy}
          stroke="rgba(255,255,255,0.15)" strokeWidth={1.5} strokeDasharray="10 8" />
        <line x1={cx + ROAD_W / 2} y1={cy} x2={400} y2={cy}
          stroke="rgba(255,255,255,0.15)" strokeWidth={1.5} strokeDasharray="10 8" />

        {/* Direction labels */}
        {[
          { label: 'NORTH', x: cx, y: 18 },
          { label: 'SOUTH', x: cx, y: 390 },
          { label: 'EAST',  x: 390, y: cy, anchor: 'end' },
          { label: 'WEST',  x: 12,  y: cy },
        ].map(({ label, x, y, anchor = 'middle' }) => (
          <text key={label} x={x} y={y} textAnchor={anchor}
            fontSize={9} fontFamily="JetBrains Mono, monospace"
            fill="rgba(255,255,255,0.3)" letterSpacing={1}>
            {label}
          </text>
        ))}

        {/* Active lane glow */}
        {activeLane === 'N' && (
          <rect x={cx - ROAD_W / 2} y={0} width={ROAD_W} height={cy - ROAD_W / 2}
            fill="rgba(34,197,94,0.06)" />
        )}
        {activeLane === 'S' && (
          <rect x={cx - ROAD_W / 2} y={cy + ROAD_W / 2} width={ROAD_W} height={400}
            fill="rgba(34,197,94,0.06)" />
        )}
        {activeLane === 'E' && (
          <rect x={cx + ROAD_W / 2} y={cy - ROAD_W / 2} width={400} height={ROAD_W}
            fill="rgba(34,197,94,0.06)" />
        )}
        {activeLane === 'W' && (
          <rect x={0} y={cy - ROAD_W / 2} width={cx - ROAD_W / 2} height={ROAD_W}
            fill="rgba(34,197,94,0.06)" />
        )}

        {/* Vehicle clusters + signal lights */}
        {['N', 'S', 'E', 'W'].map((lane) => (
          <g key={lane}>
            <VehicleCluster
              lane={lane}
              count={lanes[lane]?.vehicle_count ?? 0}
              signal={lanes[lane]?.signal ?? 'RED'}
            />
            <SignalLight lane={lane} signal={lanes[lane]?.signal ?? 'RED'} />
          </g>
        ))}

        {/* Centre brain dot */}
        <circle cx={cx} cy={cy} r={6} fill="#3b82f6" opacity={0.9}>
          <animate attributeName="r" values="5;8;5" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.5;0.9" dur="3s" repeatCount="indefinite" />
        </circle>
        <text x={cx} y={cy + 22} textAnchor="middle" fontSize={8}
          fontFamily="JetBrains Mono, monospace" fill="rgba(99,179,237,0.7)">
          AI BRAIN
        </text>
      </svg>
    </div>
  )
}
