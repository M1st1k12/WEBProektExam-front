import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { friendsApi } from '../api/friends'
import { usersApi } from '../api/users'
import { ClubLayout } from '../components/ClubLayout'
import { ProfileCard } from '../components/ProfileCard'

export function UserProfilePage() {
  const { username } = useParams()
  return <PlayerProfile key={username} username={username} />
}

function PlayerProfile({ username }) {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setError('')
    usersApi.get(username, controller.signal)
      .then(profile => { if (!controller.signal.aborted) setProfile(profile) })
      .catch(error => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [attempt, username])

  async function addFriend() {
    if (sending) return
    setSending(true)
    setError('')
    try {
      await friendsApi.invite(profile.username)
      setProfile(current => ({ ...current, friendshipStatus: 'request_sent' }))
    } catch (error) { setError(error.message) }
    finally { setSending(false) }
  }

  return (
    <ClubLayout>
      <section className="social-screen profile-screen" aria-labelledby="player-profile-title">
        <header className="social-heading profile-heading">
          <h1 id="player-profile-title">Профіль гравця</h1>
          <Link to="/friends" className="social-button social-button--subtle"><span aria-hidden="true">←</span> До друзів</Link>
        </header>
        {error && <p className="error" role="alert">{error}</p>}
        {!profile && (error ? (
          <button type="button" className="social-button social-button--subtle" onClick={() => setAttempt(value => value + 1)}>Спробувати ще раз</button>
        ) : <p role="status">Завантажуємо профіль…</p>)}
        {profile && (
          <>
            <ProfileCard profile={profile} color="teal">
              {profile.friendshipStatus === 'self' && <Link to="/profile" className="social-button social-button--subtle">Мій профіль</Link>}
              {profile.friendshipStatus === 'friends' && (
                <Link to={`/friends?${new URLSearchParams({ chat: profile.id })}`} className="social-button social-button--primary">Написати</Link>
              )}
              {profile.friendshipStatus === 'none' && (
                <button type="button" className="social-button social-button--primary" disabled={sending} onClick={addFriend}>
                  {sending ? 'Надсилаємо…' : 'Додати в друзі'}
                </button>
              )}
              {profile.friendshipStatus === 'request_sent' && <span className="social-pill" role="status">Заявку надіслано</span>}
              {profile.friendshipStatus === 'request_received' && (
                <Link to="/friends?tab=requests" className="social-button social-button--subtle">Переглянути заявку</Link>
              )}
            </ProfileCard>
            {profile.bio && <section className="social-panel social-profile-details"><h2>Про себе</h2><p>{profile.bio}</p></section>}
          </>
        )}
      </section>
    </ClubLayout>
  )
}
