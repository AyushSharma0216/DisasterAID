import { Navigate } from 'react-router-dom'
import { useAuth, roleHome } from '../store/auth.js'

export default function RoleRoute({ roles, children }) {
  const user = useAuth(s => s.user)
  if (!user) return <Navigate to="/auth/login" replace />
  if (!roles.includes(user.role)) {
    // send them to their own home instead of a 403 wall
    return <Navigate to={roleHome(user.role)} replace />
  }
  return children
}
