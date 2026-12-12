import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

function Loading() {
  return <p className="p-8 text-center text-slate-500">Loading…</p>
}

/** Lets only logged-in users through; everyone else goes to the login page. */
export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

/** Lets only admins through. Regular users are sent back to the events page. */
export function AdminRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/events" replace />
  return children
}