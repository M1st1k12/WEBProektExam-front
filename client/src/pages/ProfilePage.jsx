import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadProfile, logout } from '../auth/session'
import { ClubLayout } from '../components/ClubLayout'
import { Button } from '../components/Button'
import { ProfileEditor } from '../components/ProfileEditor'
import { ProfileCard } from '../components/ProfileCard'

export function ProfilePage() {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)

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
    <ClubLayout><section className="social-screen profile-screen"><header className="social-heading profile-heading">
      <h1>Мій профіль</h1>
      <Button className="social-button social-button--subtle" disabled={leaving} onClick={signOut}>
        {leaving ? 'Виходимо…' : 'Вийти'}
      </Button>
    </header>
      {logoutError && <p className="error" role="alert">{logoutError}</p>}

      {result.status === 'loading' && <p role="status">Завантажуємо профіль…</p>}
      {result.status === 'ready' && (
        <>
          <ProfileCard profile={result.profile}>
            {!editing && (
              <Button className="social-button social-button--primary" onClick={() => { setEditing(true); setSaved(false) }}>
                Редагувати профіль
              </Button>
            )}
            <Link className="social-button social-button--subtle" to="/friends">Друзі <span aria-hidden="true">→</span></Link>
          </ProfileCard>
          {saved && <p className="notice" role="status">Зміни збережено.</p>}
          {editing ? <ProfileEditor profile={result.profile} onCancel={() => setEditing(false)} onSaved={profile => {
            setResult({ status: 'ready', profile })
            setEditing(false)
            setSaved(true)
          }} /> : (
            <div className="profile-details-grid">
              <section className="social-panel social-profile-details">
                <h2>Про себе</h2>
                <p>{result.profile.bio || 'Опис ще не додано.'}</p>
              </section>
              <section className="social-panel social-profile-details">
                <h2>Електронна пошта</h2>
                <p>{result.profile.email}</p>
              </section>
            </div>
          )}
        </>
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
