export function Player({ user, caption, color = 'violet', name = user.username }) {
  return (
    <div className="social-player">
      <span className={'social-avatar social-avatar--' + color} aria-hidden="true">
        {user.username.slice(0, 2).toUpperCase()}
      </span>
      <div><strong>{name}</strong>{caption && <span className="social-player-caption">{caption}</span>}</div>
    </div>
  )
}

export function UserCard({ user, children }) {
  return (
    <article className="social-row">
      <Player user={user} caption="Гравець ProjectG" />
      <div className="social-row-actions">{children}</div>
    </article>
  )
}
