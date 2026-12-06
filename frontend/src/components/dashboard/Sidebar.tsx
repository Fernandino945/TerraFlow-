import React, { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { BarChart2, CloudSun, Database, Droplets, LayoutDashboard, Leaf, MapPin, Moon, RefreshCw, Settings, Sun } from 'lucide-react'
import type { ConnectionState } from '../../context/TerraFlowContext'
import { fetchUserLocation, updateUserLocation } from '../../services/api'

const navItems = [
  { to: '/', icon: <LayoutDashboard size={16} />, label: 'Panel' },
  { to: '/zones', icon: <Droplets size={16} />, label: 'Zonas' },
  { to: '/weather', icon: <CloudSun size={16} />, label: 'Clima' },
  { to: '/reports', icon: <BarChart2 size={16} />, label: 'Reportes' },
  { to: '/database', icon: <Database size={16} />, label: 'Base de Datos' },
  { to: '/settings', icon: <Settings size={16} />, label: 'Configuración' },
]

interface SidebarProps {
  connection: ConnectionState
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onRefresh: () => void
  onLocationUpdated: () => void
}

export const Sidebar: React.FC<SidebarProps> = ({ connection, theme, onToggleTheme, onRefresh, onLocationUpdated }) => {
  const { pathname } = useLocation()
  const showConnection = pathname === '/' || connection !== 'loading'
  const [spinning, setSpinning] = useState(false)
  const spinTimer = useRef<number | undefined>(undefined)
  const [locating, setLocating] = useState(false)
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => { window.clearTimeout(spinTimer.current); window.clearTimeout(toastTimer.current) }, [])

  const showToast = (text: string, ok: boolean) => {
    setToast({ text, ok })
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 6000)
  }

  // Toma la ubicación del navegador (la de este equipo), la guarda en el servidor y recarga el pronóstico.
  const handleLocate = () => {
    if (locating) return
    if (!navigator.geolocation) {
      showToast('Este navegador no permite obtener la ubicación.', false)
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async position => {
        const latitude = Number(position.coords.latitude.toFixed(4))
        const longitude = Number(position.coords.longitude.toFixed(4))
        try {
          const current = await fetchUserLocation().catch(() => null)
          await updateUserLocation({ latitude, longitude, location_name: current?.location_name || 'Predio Principal' })
          showToast(`Ubicación actualizada: ${latitude}, ${longitude}`, true)
          onLocationUpdated()
        } catch (error: any) {
          const status: number | undefined = error?.response?.status
          const detail = error?.response?.data?.detail
          showToast(
            status === 403
              ? 'El acceso público (ngrok) es de solo lectura. Guarda la ubicación desde http://localhost.'
              : status
                ? `El servidor rechazó la ubicación (HTTP ${status}${typeof detail === 'string' ? `: ${detail}` : ''}).`
                : 'No hay conexión con el servidor; la ubicación no se guardó.',
            false,
          )
        } finally {
          setLocating(false)
        }
      },
      error => {
        setLocating(false)
        showToast(
          error.code === error.PERMISSION_DENIED
            ? 'Permiso de ubicación denegado. Actívalo en el candado de la barra de direcciones.'
            : 'No se pudo obtener la ubicación. Revisa el GPS o la conexión.',
          false,
        )
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 },
    )
  }

  const handleRefresh = () => {
    setSpinning(true)
    window.clearTimeout(spinTimer.current)
    spinTimer.current = window.setTimeout(() => setSpinning(false), 900)
    onRefresh()
  }

  const dark = theme === 'dark'
  return (
  <header className="tf-navbar">
    <a className="tf-brand" href="/" aria-label="TerraFlow, ir al panel principal">
      <span className="tf-brand__mark"><Leaf size={19} /></span>
      <span><span className="tf-brand__word">TerraFlow</span><span className="tf-brand__descriptor">RIEGO INTELIGENTE</span></span>
    </a>
    <nav className="tf-nav-links" aria-label="Navegación principal">
      {navItems.map(item => <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `tf-nav-link${isActive ? ' is-active' : ''}`}>
        {item.icon}<span>{item.label}</span>
      </NavLink>)}
    </nav>
    <div className="tf-nav-actions">
      {showConnection && <div className={`tf-nav-connection ${connection === 'offline' ? 'is-offline' : connection === 'loading' ? 'is-loading' : ''}`} role="status" aria-live="polite">
        <span className="tf-nav-connection__dot" />
        <span>{connection === 'offline' ? 'Sin conexión' : connection === 'loading' ? 'Conectando' : 'En línea'}</span>
      </div>}
      <button className={`tf-nav-locate${locating ? ' is-locating' : ''}`} type="button" onClick={handleLocate} disabled={locating} aria-label="Actualizar la ubicación del predio con la de este dispositivo" title="Actualizar ubicación">
        <MapPin size={15} /><span>{locating ? 'Ubicando…' : 'Ubicación'}</span>
      </button>
      <button className="tf-theme-toggle" type="button" onClick={onToggleTheme} aria-pressed={dark} aria-label={dark ? 'Activar modo claro' : 'Activar modo oscuro'} title={dark ? 'Modo claro' : 'Modo oscuro'}>
        {dark ? <Sun size={16} /> : <Moon size={16} />}
      </button>
      <button className={`tf-nav-refresh${spinning ? ' is-spinning' : ''}`} type="button" onClick={handleRefresh} aria-label="Actualizar datos del tablero" title="Actualizar datos">
        <RefreshCw size={15} /><span>Actualizar</span>
      </button>
      {toast && <div className={`tf-nav-toast${toast.ok ? '' : ' is-error'}`} role="status" aria-live="polite">{toast.text}</div>}
    </div>
  </header>
  )
}