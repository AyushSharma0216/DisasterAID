import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Landing from './pages/Landing.jsx'
import Platform from './pages/public/Platform.jsx'
import About from './pages/public/About.jsx'
import Login from './pages/auth/Login.jsx'
import Register from './pages/auth/Register.jsx'
import CitizenShell from './components/citizen/CitizenShell.jsx'
import CitizenHome from './pages/citizen/CitizenHome.jsx'
import ReportEmergency from './pages/citizen/ReportEmergency.jsx'
import MyReports from './pages/citizen/MyReports.jsx'
import ReportDetail from './pages/citizen/ReportDetail.jsx'
import Nearby from './pages/citizen/Nearby.jsx'
import Safety from './pages/citizen/Safety.jsx'
import SOS from './pages/citizen/SOS.jsx'
import Profile from './pages/citizen/Profile.jsx'
import AuthorityProfile from './pages/command/Profile.jsx'
import UsersModeration from './pages/command/UsersModeration.jsx'
import CommandShell from './components/command/CommandShell.jsx'
import Overview from './pages/command/Overview.jsx'
import FullMap from './pages/command/FullMap.jsx'
import AllIncidents from './pages/command/AllIncidents.jsx'
import IncidentInspector from './pages/command/IncidentInspector.jsx'
import Analytics from './pages/command/Analytics.jsx'
import AdminHome from './pages/admin/AdminHome.jsx'
import AuthRoute from './routes/AuthRoute.jsx'
import RoleRoute from './routes/RoleRoute.jsx'
import { useAuth } from './store/auth.js'
import { useSocket } from './services/socket.js'
import ToastHost from './components/common/ToastHost.jsx'
import AccountListener from './components/common/AccountListener.jsx'

export default function App() {
  const bootstrap = useAuth(s => s.bootstrap)
  useEffect(() => { bootstrap() }, [bootstrap])
  useSocket()  // keeps the shared socket in sync with the access token

  return (
    <>
    <ToastHost />
    <AccountListener />
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/platform" element={<Platform />} />
      <Route path="/about" element={<About />} />

      <Route path="/auth/login" element={<Login />} />
      <Route path="/auth/register" element={<Register />} />

      {/* Citizen app — nested under one shell */}
      <Route path="/app" element={
        <AuthRoute><RoleRoute roles={['citizen','admin']}><CitizenShell /></RoleRoute></AuthRoute>
      }>
        <Route index element={<CitizenHome />} />
        <Route path="report" element={<ReportEmergency />} />
        <Route path="sos" element={<SOS />} />
        <Route path="reports" element={<MyReports />} />
        <Route path="reports/:ref" element={<ReportDetail />} />
        <Route path="nearby" element={<Nearby />} />
        <Route path="safety" element={<Safety />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="/command" element={
        <AuthRoute><RoleRoute roles={['authority','admin']}><CommandShell /></RoleRoute></AuthRoute>
      }>
        <Route index                    element={<Overview />} />
        <Route path="map"               element={<FullMap />} />
        <Route path="incidents"         element={<AllIncidents />} />
        <Route path="incidents/:ref"    element={<IncidentInspector />} />
        <Route path="analytics"         element={<Analytics />} />
        <Route path="profile"           element={<AuthorityProfile />} />
        <Route path="users"             element={<UsersModeration />} />
      </Route>
      <Route path="/admin/*" element={
        <AuthRoute><RoleRoute roles={['admin']}><AdminHome /></RoleRoute></AuthRoute>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  )
}
