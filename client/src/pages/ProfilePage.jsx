import { useEffect, useState } from 'react'
import { loadProfile } from '../auth/session'

export function ProfilePage() {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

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
    <main className="auth-page">
      <span className="brand">ProjectG</span>
      <section className="panel" aria-labelledby="profile-title">
        <h1 id="profile-title">Профіль</h1>
        {result.status === 'loading' && <p role="status">Завантажуємо профіль…</p>}
        {result.status === 'ready' && (
          <dl>
            {result.profile?.username && <><dt>Нікнейм</dt><dd>{result.profile.username}</dd></>}
            {result.profile?.email && <><dt>Електронна пошта</dt><dd>{result.profile.email}</dd></>}
          </dl>
        )}
        {result.status === 'error' && (
          <>
            <p className="error" role="alert">{result.message}</p>
            <button type="button" onClick={() => {
              setResult({ status: 'loading' })
              setAttempt(current => current + 1)
            }}>Спробувати ще раз</button>
          </>
        )}
      </section>
    </main>
  )
}
