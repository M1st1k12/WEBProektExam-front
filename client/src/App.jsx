import { useSyncExternalStore } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { isAuthenticated, subscribe } from './auth/session'
import { AuthPage } from './pages/AuthPage'
import { CatalogPage } from './pages/CatalogPage'
import { FriendsPage } from './pages/FriendsPage'
import { GamePage } from './pages/GamePage'
import { HomePage } from './pages/HomePage'
import { InvitationsPage } from './pages/InvitationsPage'
import { MatchPage } from './pages/MatchPage'
import { ProfilePage } from './pages/ProfilePage'
import { RoomPage } from './pages/RoomPage'

export function App() {
  const authenticated = useSyncExternalStore(subscribe, isAuthenticated)
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/games/:slug" element={<GamePage />} />
        <Route element={<AuthPage authenticated={authenticated} />}>
          <Route path="/login" />
          <Route path="/register" />
        </Route>
        <Route element={authenticated ? <Outlet /> : <Navigate to="/login" replace />}>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route path="/invitations" element={<InvitationsPage />} />
          <Route path="/rooms/:id" element={<RoomPage />} />
          <Route path="/matches/:id" element={<MatchPage />} />
        </Route>
        <Route path="*" element={<Navigate to={authenticated ? '/profile' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  )
}
