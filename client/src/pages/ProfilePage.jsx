import { Player } from '../components/UserCard'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadProfile, logout } from '../auth/session'
import { ClubLayout } from '../components/ClubLayout'
import { Button } from '../components/Button'

export function ProfilePage() {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function signOut() {
    setLeaving(true)
    setLogoutError('')
    try {
      await logout()
    } catch (error) {
      setLogoutError(error.message)
      setLeaving(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    loadProfile(controller.signal)
      .then(profile => {
        if (!controller.signal.aborted) setResult({ status: 'ready', profile })
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ status: 'error', message: error.message })
      })
    return () => controller.abort()
  }, [attempt])

  return (
    <ClubLayout><section className="social-screen"><header className="social-heading">
      <h1>Мій профіль</h1>
      <Button className="social-button social-button--subtle" disabled={leaving} onClick={signOut}>
        {leaving ? 'Виходимо…' : 'Вийти'}
      </Button>
    </header>
      {logoutError && <p className="error" role="alert">{logoutError}</p>}

      {result.status === 'loading' && <p role="status">Завантажуємо профіль…</p>}
      {result.status === 'ready' && (
        <div className="social-profile-banner">
          <Player user={result.profile} color="lime" caption={result.profile.email} />
          <Link className="social-button social-button--primary" to="/friends">Мої друзі →</Link>
        </div>
      )}
      {result.status === 'error' && (
        <>
          <p className="error" role="alert">{result.message}</p>
          <Button onClick={() => {
            setResult({ status: 'loading' })
            setAttempt(current => current + 1)
          }}>Спробувати ще раз</Button>
        </>
      )}
    </section></ClubLayout>
  )
}
