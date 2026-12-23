import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadProfile } from '../auth/session'
import { Avatar } from './Avatar'

export function LibraryAccountLink() {
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    const request = new AbortController()
    loadProfile(request.signal)
      .then(profile => { if (!request.signal.aborted) setProfile(profile) })
      .catch(() => {})
    return () => request.abort()
  }, [])

  return (
    <Link className="library-account" to="/profile">
      <Avatar user={profile} color="lime" />
      <span className="library-account-copy">
        {profile && <strong>{profile.displayName?.trim() || profile.username}</strong>}
        <span>Мій профіль</span>
      </span>
      <span className="library-account-arrow" aria-hidden="true">›</span>
    </Link>
  )
}
