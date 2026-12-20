'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Dashboard } from '@/components/views/Dashboard'
import { Drivers } from '@/components/views/Drivers'
import { Trips } from '@/components/views/Trips'
import { InstallButton, useInstall } from '@/components/install'
import type { Role } from '@/lib/auth'
import { LedgerProvider } from '@/lib/store'
import { createClient } from '@/lib/supabase/client'
import type { Ledger, View } from '@/lib/types'

const adminNav: { id: View; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'trips', label: 'Trips' },
  { id: 'drivers', label: 'Drivers' },
]

const driverNav: { id: View; label: string }[] = [{ id: 'trips', label: 'My trips' }]

export function App({ role, initialLedger }: { role: Role; initialLedger: Ledger }) {
  return (
    <LedgerProvider initialLedger={initialLedger}>
      <Shell role={role} />
    </LedgerProvider>
  )
}

function Shell({ role }: { role: Role }) {
  const router = useRouter()
  const install = useInstall()
  const nav = role === 'admin' ? adminNav : driverNav
  const [view, setView] = useState<View>(role === 'admin' ? 'dashboard' : 'trips')
  const [recordTrip, setRecordTrip] = useState(false)
  const closeRecord = useCallback(() => setRecordTrip(false), [])

  useEffect(() => {
    document.title = view === 'dashboard' ? 'Mahadev Travels' : `${nav.find((item) => item.id === view)?.label} · Mahadev Travels`
  }, [nav, view])

  function openRecord() {
    setView('trips')
    setRecordTrip(true)
  }

  function go(next: View) {
    if (role === 'driver' && next !== 'trips') return
    setView(next)
    if (next !== 'trips') setRecordTrip(false)
  }

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="seal" aria-hidden="true">
            M
          </span>
          <div>
            <strong>Mahadev</strong>
            <small>{role === 'admin' ? 'Owner' : 'Driver'}</small>
          </div>
        </div>
        <button type="button" className="install" onClick={() => void signOut()}>
          Logout
        </button>
      </header>

      <aside className="sidebar">
        <div className="brand">
          <span className="seal" aria-hidden="true">
            M
          </span>
          <div>
            <strong>Mahadev</strong>
            <small>{role === 'admin' ? 'Owner' : 'Driver'}</small>
          </div>
        </div>
        <nav aria-label="Sections">
          {nav.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={view === item.id ? 'page' : undefined}
              onClick={() => go(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          {role === 'admin' ? (
            <InstallButton
              installed={install.installed}
              canPrompt={install.canPrompt}
              onInstall={() => void install.promptInstall()}
            />
          ) : null}
          <button type="button" className="install" onClick={() => void signOut()}>
            Logout
          </button>
        </div>
      </aside>

      <main className="main">
        {role === 'admin' ? (
          <div hidden={view !== 'dashboard'}>
            <Dashboard onRecord={openRecord} />
          </div>
        ) : null}
        <div hidden={view !== 'trips'}>
          <Trips role={role} startNew={recordTrip} onCloseNew={closeRecord} />
        </div>
        {role === 'admin' ? (
          <div hidden={view !== 'drivers'}>
            <Drivers />
          </div>
        ) : null}
      </main>

      <nav className="tabbar" aria-label="Sections">
        {nav.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={view === item.id ? 'page' : undefined}
            onClick={() => go(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
