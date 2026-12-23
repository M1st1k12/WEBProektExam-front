import { useState } from 'react'

export function Avatar({ user, color = 'violet' }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const avatar = user?.avatarUrl
  const name = user?.displayName?.trim() || user?.username || 'PG'
  const showAvatar = avatar && /^https?:\/\//i.test(avatar) && avatar !== failedUrl

  return (
    <span className={`social-avatar social-avatar--${color}`} aria-hidden="true">
      {showAvatar ? (
        <img src={avatar} alt="" referrerPolicy="no-referrer" onError={() => setFailedUrl(avatar)} />
      ) : Array.from(name).slice(0, 2).join('').toLocaleUpperCase('uk-UA')}
    </span>
  )
}
