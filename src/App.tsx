import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/useAuth'
import { isSupabaseConfigured } from './supabaseClient'
import Layout from './components/Layout'
import Login from './pages/Login'
import Invite from './pages/Invite'
import Feed from './pages/Feed'
import NewPost from './pages/NewPost'
import AdminInvites from './pages/AdminInvites'
import Profile from './pages/Profile'

function SetupNeeded() {
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand-mark" aria-hidden />
        <h1>snaptoc</h1>
        <p>This app isn't connected to a Supabase project yet.</p>
        <p className="muted small">
          Create a <code>.env</code> file (see <code>.env.example</code>) with your Supabase project URL
          and anon key, then restart the dev server.
        </p>
      </div>
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <div className="page-state">Loading…</div>
  if (!session) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth()
  if (loading) return <div className="page-state">Loading…</div>
  if (!profile?.is_admin) return <Navigate to="/" replace />
  return <>{children}</>
}

function AppRoutes() {
  const { session } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/invite/:code" element={session ? <Navigate to="/" replace /> : <Invite />} />

      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Feed />} />
        <Route path="/new" element={<NewPost />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/:userId" element={<Profile />} />
        <Route
          path="/invites"
          element={
            <RequireAdmin>
              <AdminInvites />
            </RequireAdmin>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  if (!isSupabaseConfigured) return <SetupNeeded />

  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
