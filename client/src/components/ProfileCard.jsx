import { Avatar } from './Avatar'
import '../styles/profile.css'

export function ProfileCard({ profile, color = 'lime', children }) {
  const name = profile.displayName?.trim() || profile.username

  return (
    <div className="profile-card">
      <div className="profile-cover" aria-hidden="true" />
      <div className="profile-card-body">
        <Avatar user={profile} color={color} />
        <div className="profile-identity">
          <h2>{name}</h2>
          <p>@{profile.username}</p>
        </div>
        <div className="social-profile-actions">{children}</div>
      </div>
    </div>
  )
}
