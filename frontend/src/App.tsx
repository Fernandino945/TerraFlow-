import React, { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Sidebar } from './components/dashboard/Sidebar'
import { Dashboard } from './pages/Dashboard'
import { Zones } from './pages/Zones'
import { Weather } from './pages/Weather'
import { Reports } from './pages/Reports'
import { Settings } from './pages/Settings'
import { DatabaseExplorer } from './pages/DatabaseExplorer'
import { TerraFlowContext, ConnectionState } from './context/TerraFlowContext'

type Theme = 'light' | 'dark'
const THEME_KEY = 'terraflow-theme'

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch { /* sin almacenamiento: se usa el tema claro */ }
  return 'light'
}

export default function App() {
  const [connection, setConnection] = useState<ConnectionState>('loading')
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try { localStorage.setItem(THEME_KEY, theme) } catch { /* ignorar */ }
  }, [theme])

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <TerraFlowContext.Provider value={{ connection, setConnection, refreshVersion }}>
      <div className="tf-app">
        {/* La barra superior no se reinicia: solo cambia la `key` de lo que hay debajo */}
        <Sidebar
          connection={connection}
          theme={theme}
          onToggleTheme={() => setTheme(current => (current === 'dark' ? 'light' : 'dark'))}
          onRefresh={() => setRefreshVersion(value => value + 1)}
        />
        <Routes key={refreshVersion}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/zones" element={<Zones />} />
          <Route path="/weather" element={<Weather />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/database" element={<DatabaseExplorer />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </div>
      </TerraFlowContext.Provider>
    </BrowserRouter>
  )
}