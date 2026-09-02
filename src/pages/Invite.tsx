import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

type CheckState = 'checking' | 'valid' | 'invalid'

export default function Invite() {
  const { code } = useParams<{ code: string }>()
  const [checkState, setCheckState] = useState<CheckState>('checking')
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    async function check() {
      if (!code) return
      const { data, error } = await supabase.rpc('check_invite', { invite_code: code })
      if (cancelled) return
      setCheckState(!error && data ? 'valid' : 'invalid')
    }
    check()
    return () => {
      cancelled = true
    }
  }, [code])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setStatus('sending')
    setErrorMessage('')

    const { data, error } = await supabase.functions.invoke('redeem-invite', {
      body: { code, email },
    })

    if (error || data?.error) {
      setStatus('error')
      setErrorMessage(data?.error ?? error?.message ?? 'Something went wrong. Please try again.')
      return
    }
    setStatus('sent')
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand-mark" aria-hidden />
        <h1>snaptoc</h1>

        {checkState === 'checking' && <p className="muted">Checking your invite…</p>}

        {checkState === 'invalid' && (
          <p className="error-msg">
            This invite link is invalid, expired, or already used. Ask whoever invited you for a fresh
            one.
          </p>
        )}

        {checkState === 'valid' &&
          (status === 'sent' ? (
            <p className="success-msg">
              You're in! Check <strong>{email}</strong> for a link to finish signing in.
            </p>
          ) : (
            <>
              <p className="muted">You've been invited to join. Enter your email to get started.</p>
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
                  {status === 'sending' ? 'Joining…' : 'Join snaptoc'}
                </button>
                {status === 'error' && <p className="error-msg">{errorMessage}</p>}
              </form>
            </>
          ))}
      </div>
    </div>
  )
}
