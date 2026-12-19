'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { loginEmail } from '@/lib/auth'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: loginEmail(login),
      password,
    })
    setSaving(false)
    if (signInError) {
      setError('Login or password is not correct.')
      return
    }
    router.replace('/')
    router.refresh()
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={(event) => void onSubmit(event)}>
        <div className="brand">
          <span className="seal" aria-hidden="true">
            M
          </span>
          <div>
            <strong>Mahadev</strong>
            <small>Travels</small>
          </div>
        </div>
        <h1>Sign in</h1>
        <p className="lede">Drivers sign in with their name and contact number.</p>
        {error ? <p className="form-error">{error}</p> : null}
        <label className="field">
          <span>Login</span>
          <input value={login} onChange={(event) => setLogin(event.target.value)} autoComplete="username" />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        </label>
        <button type="submit" className="btn" disabled={saving || !login.trim() || !password}>
          Sign in
        </button>
      </form>
    </main>
  )
}
