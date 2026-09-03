import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
import { supabase } from '../supabaseClient'
import InstallHint from './InstallHint'

export default function Layout() {
  const { profile } = useAuth()
  const { pathname } = useLocation()
  const isFeed = pathname === '/'

  return (
    <div className="app-shell">
      <InstallHint />
      <header className="top-bar">
        <span className="top-bar-title">snaptoc</span>
        <button className="icon-btn" onClick={() => supabase.auth.signOut()} aria-label="Sign out">
          Sign out
        </button>
      </header>

      <main className={`app-content ${isFeed ? 'full-bleed' : ''}`}>
        <Outlet />
      </main>

      <nav className="bottom-nav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          Feed
        </NavLink>
        <NavLink to="/new" className={({ isActive }) => (isActive ? 'active' : '')}>
          + Post
        </NavLink>
        {profile?.is_admin && (
          <NavLink to="/invites" className={({ isActive }) => (isActive ? 'active' : '')}>
            Invites
          </NavLink>
        )}
      </nav>
    </div>
  )
}
