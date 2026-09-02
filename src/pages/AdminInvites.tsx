import { useEffect, useState } from 'react'
import { useAuth } from '../lib/useAuth'
import { createInvite, fetchInvites, inviteLink } from '../lib/api'
import type { Invite } from '../types'
import { timeAgo } from '../lib/format'

export default function AdminInvites() {
  const { session } = useAuth()
  const [invites, setInvites] = useState<Invite[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [error, setError] = useState('')

  async function load() {
    try {
      setInvites(await fetchInvites())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load invites.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleCreate() {
    if (!session) return
    setCreating(true)
    setError('')
    try {
      const invite = await createInvite(session.user.id)
      setInvites((prev) => [invite, ...prev])
      await copy(invite.code)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create an invite.')
    } finally {
      setCreating(false)
    }
  }

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(inviteLink(code))
      setCopiedCode(code)
      setTimeout(() => setCopiedCode((c) => (c === code ? null : c)), 2000)
    } catch {
      // clipboard API unavailable — the link is still shown on screen
    }
  }

  function status(invite: Invite): { label: string; className: string } {
    if (invite.used_by) return { label: 'used', className: 'tag used' }
    if (new Date(invite.expires_at).getTime() < Date.now()) return { label: 'expired', className: 'tag expired' }
    return { label: 'pending', className: 'tag pending' }
  }

  return (
    <div className="invites-page">
      <button onClick={handleCreate} disabled={creating}>
        {creating ? 'Creating…' : '+ New invite link'}
      </button>
      {error && <p className="error-msg">{error}</p>}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : invites.length === 0 ? (
        <p className="muted">No invites yet. Create one to bring in a friend.</p>
      ) : (
        <ul className="invite-list">
          {invites.map((invite) => {
            const s = status(invite)
            return (
              <li key={invite.id} className="invite-row">
                <div>
                  <div className="invite-link-text">{inviteLink(invite.code)}</div>
                  <div className="muted small">
                    created {timeAgo(invite.created_at)}
                    {invite.used_at && ` · used ${timeAgo(invite.used_at)}`}
                  </div>
                </div>
                <span className={s.className}>{s.label}</span>
                {!invite.used_by && (
                  <button className="icon-btn" onClick={() => copy(invite.code)} aria-label="Copy invite link">
                    {copiedCode === invite.code ? 'Copied!' : 'Copy'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
