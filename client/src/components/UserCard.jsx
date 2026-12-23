import { Link } from 'react-router-dom'
import { userProfileUrl } from '../api/users'
import { Avatar } from './Avatar'

export function Player({ user, caption, color = 'violet', name = user.username, linked = false }) {
  return (
    <div className="social-player">
      <Avatar user={user} color={color} />
      <div>
        <strong>{linked ? <Link className="social-profile-link" to={userProfileUrl(user.username)}>{name}</Link> : name}</strong>
        {caption && <span className="social-player-caption">{caption}</span>}
      </div>
    </div>
  )
}

export function UserCard({ user, children }) {
  return (
    <article className="social-row">
      <Player user={user} name={user.displayName?.trim() || user.username} caption={`@${user.username}`} linked />
      <div className="social-row-actions">{children}</div>
    </article>
  )
}
