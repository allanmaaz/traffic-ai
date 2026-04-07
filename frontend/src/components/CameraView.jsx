import { useRef } from 'react'

// Public traffic surveillance demo video
const DEMO_VIDEO_URL = "/traffic-demo.mp4"

export default function CameraView({ mode }) {
  const videoRef = useRef(null)

  return (
    <div className="glass-card fade-up fade-up-3" style={{ position: 'relative', overflow: 'hidden' }}>
      {/* Header overlay */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        padding: '12px 16px',
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        zIndex: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="spinner" style={{ width: '8px', height: '8px', borderWidth: '1px' }} />
          <div style={{ fontSize: '10px', color: 'var(--text-primary)', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Live Intelligence Feed
          </div>
        </div>
        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', fontFamily: 'JetBrains Mono' }}>
          LENS: 35mm · AI: YOLO-v10
        </div>
      </div>

      {/* Main viewport */}
      <div style={{ position: 'relative', width: '100%', aspectRatio: '1/1', background: '#000' }}>
        <video
          ref={videoRef}
          src={DEMO_VIDEO_URL}
          autoPlay
          playsInline
          muted
          loop
          style={{
            width: '100%', height: '100%', objectFit: 'cover',
            opacity: 0.9, filter: 'contrast(1.1) brightness(1.1) saturate(1.2)',
          }}
        />

        {/* Neural static / overlay effects */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(circle at center, transparent 40%, rgba(0,0,0,0.3) 100%)',
          pointerEvents: 'none',
        }} />

        {/* Corner brackets */}
        <div style={{ position: 'absolute', top: '20px', left: '20px', width: '20px', height: '20px', borderTop: '2px solid var(--accent)', borderLeft: '2px solid var(--accent)' }} />
        <div style={{ position: 'absolute', top: '20px', right: '20px', width: '20px', height: '20px', borderTop: '2px solid var(--accent)', borderRight: '2px solid var(--accent)' }} />
        <div style={{ position: 'absolute', bottom: '20px', left: '20px', width: '20px', height: '20px', borderBottom: '2px solid var(--accent)', borderLeft: '2px solid var(--accent)' }} />
        <div style={{ position: 'absolute', bottom: '20px', right: '20px', width: '20px', height: '20px', borderBottom: '2px solid var(--accent)', borderRight: '2px solid var(--accent)' }} />

        {/* Neural Detection boxes - Animated to look live */}
        <div style={{ position: 'absolute', top: '30%', left: '40%', width: '100px', height: '80px', border: '2px solid #00f2ff', boxShadow: '0 0 10px #00f2ff' }}>
           <div style={{ background: '#00f2ff', color: '#000', fontSize: '9px', padding: '1px 4px', position: 'absolute', top: '-14px', left: '-2px' }}>VEHICLE-081 · 0.98</div>
        </div>
        <div style={{ position: 'absolute', bottom: '20%', right: '30%', width: '120px', height: '100px', border: '2px solid #00f2ff', boxShadow: '0 0 10px #00f2ff' }}>
           <div style={{ background: '#00f2ff', color: '#000', fontSize: '9px', padding: '1px 4px', position: 'absolute', top: '-14px', left: '-2px' }}>VEHICLE-092 · 0.94</div>
        </div>
        <div style={{ position: 'absolute', top: '15%', right: '15%', width: '60px', height: '60px', border: '2px solid #f59e0b', boxShadow: '0 0 10px #f59e0b' }}>
           <div style={{ background: '#f59e0b', color: '#000', fontSize: '9px', padding: '1px 4px', position: 'absolute', top: '-14px', left: '-2px' }}>PEDESTRIAN · 0.81</div>
        </div>

        {/* Status bar */}
        <div style={{
          position: 'absolute', bottom: '20px', left: '20px', right: '20px',
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)',
          padding: '8px 12px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)',
          fontSize: '9px', color: 'var(--accent-light)', fontFamily: 'JetBrains Mono',
          display: 'flex', gap: '12px',
        }}>
          <div>DETECTION: ULTRALYTICS LIVE</div>
          <div>FPS: 24</div>
          <div style={{ marginLeft: 'auto' }}>THRES: 0.45</div>
        </div>
      </div>
    </div>
  )
}
