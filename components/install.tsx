'use client'

import { useEffect, useState } from 'react'

type InstallPrompt = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function runningInstalled() {
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
}

export function useInstall() {
  const [promptEvent, setPromptEvent] = useState<InstallPrompt | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    setInstalled(runningInstalled())
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as InstallPrompt)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  async function promptInstall() {
    if (!promptEvent) return
    await promptEvent.prompt()
    const choice = await promptEvent.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setPromptEvent(null)
  }

  return { installed, canPrompt: promptEvent !== null, promptInstall }
}

export function InstallButton({
  installed,
  canPrompt,
  onInstall,
  compact = false,
}: {
  installed: boolean
  canPrompt: boolean
  onInstall: () => void
  compact?: boolean
}) {
  const [help, setHelp] = useState(false)
  if (installed) return null

  return (
    <div className={compact ? 'install-compact' : undefined}>
      <button
        type="button"
        className="install"
        onClick={() => {
          if (!canPrompt) {
            setHelp((open) => !open)
            return
          }
          onInstall()
        }}
      >
        {compact ? 'Install' : 'Install app'}
      </button>
      {help ? (
        <p className="hint">
          {compact
            ? 'On iPhone, tap Share, then Add to Home Screen. On Android, use Install app in the browser menu.'
            : 'In Chrome or Edge, use the install icon in the address bar.'}
        </p>
      ) : null}
    </div>
  )
}
