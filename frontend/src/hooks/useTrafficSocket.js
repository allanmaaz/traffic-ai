import { useState, useEffect, useRef, useCallback } from 'react'

const WS_URL = 'ws://localhost:8000/ws'
const RECONNECT_DELAY = 2000

/**
 * useTrafficSocket — WebSocket hook for real-time traffic data.
 *
 * Returns:
 *   data        — latest TrafficUpdate object (or null)
 *   connected   — boolean connection state
 *   error       — connection error message (or null)
 */
export function useTrafficSocket() {
  const [data, setData]           = useState(null)
  const [connected, setConnected] = useState(false)
  const [error, setError]         = useState(null)
  const wsRef      = useRef(null)
  const timerRef   = useRef(null)
  const mountedRef = useRef(true)

  const connect = useCallback(() => {
    if (!mountedRef.current) return
    try {
      const ws = new WebSocket(WS_URL)
      wsRef.current = ws

      ws.onopen = () => {
        if (!mountedRef.current) return
        setConnected(true)
        setError(null)
      }

      ws.onmessage = (evt) => {
        if (!mountedRef.current) return
        try {
          setData(JSON.parse(evt.data))
        } catch { /* ignore malformed frames */ }
      }

      ws.onerror = () => {
        if (!mountedRef.current) return
        setConnected(false)
        setError('WebSocket error')
      }

      ws.onclose = () => {
        if (!mountedRef.current) return
        setConnected(false)
        // Auto-reconnect
        timerRef.current = setTimeout(connect, RECONNECT_DELAY)
      }
    } catch (err) {
      setError(err.message)
      timerRef.current = setTimeout(connect, RECONNECT_DELAY)
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    connect()
    return () => {
      mountedRef.current = false
      clearTimeout(timerRef.current)
      wsRef.current?.close()
    }
  }, [connect])

  return { data, connected, error }
}
