import { useEffect, useState, useSyncExternalStore } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { isAuthenticated, restoreSession, subscribe } from './auth/session'
import { SessionLoading } from './components/AccountPanel'
import { AuthPage } from './pages/AuthPage'
import { CatalogPage } from './pages/CatalogPage'
import { FriendsPage } from './pages/FriendsPage'
import { GamePage } from './pages/GamePage'
import { HomePage } from './pages/HomePage'
import { InvitationsPage } from './pages/InvitationsPage'
import { MatchPage } from './pages/MatchPage'
import { ProfilePage } from './pages/ProfilePage'
import { RoomPage } from './pages/RoomPage'
import { UserProfilePage } from './pages/UserProfilePage'
import { NotificationsProvider } from './notifications/NotificationsProvider'

export function App() {
  const authenticated = useSyncExternalStore(subscribe, isAuthenticated)
  const [restoring, setRestoring] = useState(true)

  useEffect(() => {
    let active = true
    restoreSession()
      .catch(() => {})
      .finally(() => { if (active) setRestoring(false) })
    return () => { active = false }
  }, [])

  const sessionStatus = <SessionLoading />
  const authPage = restoring ? sessionStatus : <AuthPage authenticated={authenticated} />

  return (
    <BrowserRouter>
      <NotificationsProvider authenticated={authenticated}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/games/:slug" element={<GamePage authenticated={authenticated} restoring={restoring} />} />
        <Route path="/login" element={authPage} />
        <Route path="/register" element={authPage} />
        <Route element={restoring ? sessionStatus : authenticated ? <Outlet /> : <Navigate to="/login" replace />}>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/users/:username" element={<UserProfilePage />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route path="/invitations" element={<InvitationsPage />} />
          <Route path="/rooms/:id" element={<RoomPage />} />
          <Route path="/matches/:id" element={<MatchPage />} />
        </Route>
        <Route path="*" element={restoring ? sessionStatus : <Navigate to={authenticated ? '/profile' : '/login'} replace />} />
      </Routes>
      </NotificationsProvider>
    </BrowserRouter>
  )
}
