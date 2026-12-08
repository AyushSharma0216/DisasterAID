import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../store/auth.js'

export default function AuthRoute({ children }) {
  const loc = useLocation()
  const user = useAuth(s => s.user)
  const token = useAuth(s => s.accessToken)
  if (!user || !token) {
    return <Navigate to={`/auth/login?next=${encodeURIComponent(loc.pathname)}`} replace />
  }
  return children
}
