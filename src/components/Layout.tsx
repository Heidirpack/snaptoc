import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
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
        <NavLink to="/profile" className={({ isActive }) => (isActive ? 'active' : '')}>
          Profile
        </NavLink>
      </nav>
    </div>
  )
}
