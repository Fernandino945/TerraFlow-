import React, { useEffect, useRef, useState } from 'react'
import { Droplets, Thermometer, Wifi, WifiOff } from 'lucide-react'
import { SensorReading, ValveState } from '../../services/api'
import { TrafficLight } from './TrafficLight'

interface Props {
  sensor: SensorReading
  valve?: ValveState
  onToggleValve: (valve_id: string, action: 'open' | 'close') => Promise<void> | void
  onToggleAuto: (valve_id: string, auto: boolean) => Promise<void> | void
  /** Motivo de suspensión del sistema (por ejemplo «FAILSAFE: sin heartbeat…»). */
  suspensionReason?: string
}

// Traduce un error de axios a un mensaje que el usuario pueda entender.
function describeError(error: any): string {
  const status: number | undefined = error?.response?.status
  const detail = error?.response?.data?.detail
  if (status === 403) return 'El acceso público (ngrok) es de solo lectura. Controla la válvula desde http://localhost.'
  if (status === 404) return 'El servidor no encontró esta válvula.'
  if (status) return `El servidor rechazó la orden (HTTP ${status}${typeof detail === 'string' ? `: ${detail}` : ''}).`
  return 'No hay conexión con el servidor; la orden no se envió.'
}

export const ZoneCard: React.FC<Props> = ({ sensor, valve, onToggleValve, onToggleAuto, suspensionReason }) => {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null)
  const noteTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(noteTimer.current), [])

  const run = async (action: () => Promise<void> | void, okText: string) => {
    if (busy) return
    setBusy(true)
    setNote(null)
    try {
      await action()
      setNote({ text: okText, ok: true })
    } catch (error) {
      setNote({ text: describeError(error), ok: false })
    } finally {
      setBusy(false)
      window.clearTimeout(noteTimer.current)
      noteTimer.current = window.setTimeout(() => setNote(null), 8000)
    }
  }
  const failsafe = (suspensionReason || '').startsWith('FAILSAFE')

  const desiredOpen = valve?.desired_status === 'open'
  const actualOpen = valve?.actual_status === 'open'
  const isAuto = valve?.auto_mode ?? true

  const humidityColor =
    sensor.status === 'red' ? '#ef4444' :
    sensor.status === 'yellow' ? '#fbbf24' : '#4ade80'

  const humidityBarWidth = `${Math.min(100, Math.max(0, sensor.humidity))}%`

  return (
    <div className="card p-5 flex flex-col gap-4 hover:border-green-700 transition-colors duration-200">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
            {sensor.zone_name}
          </div>
          <div className="mono text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {sensor.sensor_id}
          </div>
        </div>
        <TrafficLight status={sensor.status} size="sm" />
      </div>

      {/* Humidity bar */}
      <div>
        <div className="flex justify-between items-center mb-1.5">
          <div className="flex items-center gap-1.5">
            <Droplets size={14} style={{ color: '#38bdf8' }} />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Humedad</span>
          </div>
          <span className="mono font-medium text-sm" style={{ color: humidityColor }}>
            {sensor.humidity.toFixed(1)}%
          </span>
        </div>
        <div className="rounded-full overflow-hidden" style={{ height: 6, background: '#1e2a18' }}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: humidityBarWidth, backgroundColor: humidityColor }}
          />
        </div>
      </div>

      {/* Temperature */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Thermometer size={14} style={{ color: '#f59e0b' }} />
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Temperatura</span>
        </div>
        <span className="mono text-sm" style={{ color: 'var(--text-primary)' }}>
          {sensor.temperature.toFixed(1)}°C
        </span>
      </div>

      {/* Valve control */}
      {valve && (
        <div className="pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Válvula
            </span>
            <div className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: actualOpen ? '#4ade80' : '#ef4444' }}
              />
              <span className="mono text-xs" style={{ color: actualOpen ? '#4ade80' : '#ef4444' }}>
                Real: {actualOpen ? 'ABIERTA' : 'CERRADA'}
              </span>
              <span className="mono text-xs" style={{ color: desiredOpen === actualOpen ? 'var(--text-muted)' : '#fbbf24' }}>
                Deseada: {desiredOpen ? 'ABIERTA' : 'CERRADA'}
              </span>
            </div>
          </div>

          {/* Mode toggle */}
          <div className="flex gap-2 mb-2">
            <button
              onClick={() => run(() => onToggleAuto(valve.valve_id, true), 'Modo automático activado.')} disabled={busy}
              className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: isAuto ? 'rgba(74,222,128,0.15)' : '#1e2a18',
                color: isAuto ? '#4ade80' : 'var(--text-muted)',
                border: `1px solid ${isAuto ? '#4ade80' : 'var(--border)'}`,
              }}
            >
              AUTO
            </button>
            <button
              onClick={() => run(() => onToggleAuto(valve.valve_id, false), 'Modo manual activado.')} disabled={busy}
              className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: !isAuto ? 'rgba(251,191,36,0.15)' : '#1e2a18',
                color: !isAuto ? '#fbbf24' : 'var(--text-muted)',
                border: `1px solid ${!isAuto ? '#fbbf24' : 'var(--border)'}`,
              }}
            >
              MANUAL
            </button>
          </div>

          {/* Open/Close buttons */}
          {!isAuto && (
            <div className="flex gap-2">
              <button
                onClick={() => run(() => onToggleValve(valve.valve_id, 'open'), failsafe ? 'Orden enviada, pero el sistema está en failsafe y la cerrará.' : 'Orden de abrir enviada. «Real» cambia cuando el nodo lo confirme.')}
                disabled={desiredOpen || busy}
                className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-40"
                style={{
                  background: desiredOpen ? 'rgba(74,222,128,0.08)' : 'rgba(74,222,128,0.2)',
                  color: '#4ade80',
                  border: '1px solid rgba(74,222,128,0.3)',
                }}
              >
                Abrir
              </button>
              <button
                onClick={() => run(() => onToggleValve(valve.valve_id, 'close'), 'Orden de cerrar enviada.')}
                disabled={!desiredOpen || busy}
                className="flex-1 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-40"
                style={{
                  background: !desiredOpen ? 'rgba(239,68,68,0.08)' : 'rgba(239,68,68,0.2)',
                  color: '#ef4444',
                  border: '1px solid rgba(239,68,68,0.3)',
                }}
              >
                Cerrar
              </button>
            </div>
          )}
          {!isAuto && failsafe && (
            <p className="text-xs mt-2" style={{ color: '#fbbf24' }}>
              Failsafe activo: el nodo no envía señal hace más de 90 s. Conecta el ESP32 para poder regar manualmente.
            </p>
          )}
          {note && (
            <p className="text-xs mt-2" role="status" aria-live="polite" style={{ color: note.ok ? '#4ade80' : '#fca5a5' }}>
              {note.text}
            </p>
          )}

          {isAuto && (
            <div
              className="text-center py-2 rounded-lg text-xs"
              style={{ background: '#1e2a18', color: 'var(--text-muted)' }}
            >
              Control automático activo
            </div>
          )}
        </div>
      )}
    </div>
  )
}