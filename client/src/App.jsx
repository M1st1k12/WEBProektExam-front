import { useSyncExternalStore } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { isAuthenticated, subscribe } from './auth/session'
import { AuthPage } from './pages/AuthPage'
import { ProfilePage } from './pages/ProfilePage'

export function App() {
  const authenticated = useSyncExternalStore(subscribe, isAuthenticated)
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" authenticated={authenticated} />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" authenticated={authenticated} />} />
        <Route path="/profile" element={authenticated ? <ProfilePage /> : <Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to={authenticated ? '/profile' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  )
}
