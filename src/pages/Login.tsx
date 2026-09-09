import { useState, type FormEvent } from 'react'
import { supabase } from '../supabaseClient'

export default function Login() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setStatus('sending')
    setErrorMessage('')

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    })

    if (error) {
      setStatus('error')
      setErrorMessage(
        error.message.toLowerCase().includes('signups not allowed') ||
          error.message.toLowerCase().includes('not found')
          ? "We don't recognize that email. You need an invite link from a member to join."
          : error.message,
      )
      return
    }
    setStatus('sent')
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand-mark" aria-hidden />
        <h1>snaptoc</h1>
        <p className="muted">A private photo feed, just for us.</p>

        {status === 'sent' ? (
          <p className="success-msg">
            Check <strong>{email}</strong> for a login link.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <button type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending link…' : 'Send login link'}
            </button>
            {status === 'error' && <p className="error-msg">{errorMessage}</p>}
          </form>
        )}

        <p className="muted small">Don't have an account? You'll need an invite link from a friend.</p>
      </div>
    </div>
  )
}
