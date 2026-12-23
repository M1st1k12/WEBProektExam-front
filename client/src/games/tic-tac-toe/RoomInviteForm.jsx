import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { friendsApi } from '../../api/friends'

export function RoomInviteForm({ onInvite, variant }) {
  const [friends, setFriends] = useState(null)
  const [friendId, setFriendId] = useState('')
  const [loadError, setLoadError] = useState('')
  const [sendError, setSendError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [sending, setSending] = useState(false)
  const pending = useRef(false)

  useEffect(() => {
    const request = new AbortController()
    setLoadError('')
    friendsApi.list(request.signal)
      .then(users => { if (!request.signal.aborted) setFriends(users) })
      .catch(error => { if (!request.signal.aborted) setLoadError(error.message) })
    return () => request.abort()
  }, [attempt])

  async function invite(event) {
    event.preventDefault()
    const friend = friends.find(user => user.id === friendId)
    if (!friend || pending.current) return

    pending.current = true
    setSending(true)
    setSendError('')
    try { await onInvite(friend) }
    catch (error) { setSendError(error.message) }
    finally {
      pending.current = false
      setSending(false)
    }
  }

  if (loadError) return (
    <div className="tac-online-stack">
      <p className="error" role="alert">{loadError}</p>
      <button type="button" className="tac-button" onClick={() => setAttempt(value => value + 1)}>Оновити список друзів</button>
    </div>
  )

  if (!friends) return <p role="status">Завантажуємо друзів…</p>
  if (!friends.length) return <p>Спочатку додай когось у <Link to="/friends">список друзів</Link>.</p>

  const cards = variant === 'cards'
  return (
    <form className={cards ? 'tac-invite-form tac-invite-form--cards' : 'tac-invite-form'} onSubmit={invite} aria-busy={sending}>
      {cards ? (
        <div className="tac-friend-options" role="radiogroup" aria-label="Обери друга">
          {friends.map(friend => {
            const name = friend.displayName?.trim() || friend.username
            return (
              <label className="tac-friend-option" key={friend.id}>
                <span className="tac-friend-avatar" aria-hidden="true">{Array.from(name).slice(0, 2).join('').toLocaleUpperCase('uk-UA')}</span>
                <span className="tac-friend-name">
                  <strong>{name}</strong>
                  {name !== friend.username && <small>@{friend.username}</small>}
                </span>
                <input type="radio" name="tac-invite-friend" value={friend.id} checked={friendId === friend.id}
                  onChange={() => { setFriendId(friend.id); setSendError('') }} disabled={sending} required />
              </label>
            )
          })}
        </div>
      ) : (
        <>
          <label htmlFor="tac-invite-friend">Кого запросити?</label>
          <select id="tac-invite-friend" value={friendId} onChange={event => setFriendId(event.target.value)} disabled={sending} required>
            <option value="">Обери друга</option>
            {friends.map(friend => <option key={friend.id} value={friend.id}>{friend.displayName?.trim() ? `${friend.displayName} · @${friend.username}` : friend.username}</option>)}
          </select>
        </>
      )}
      <button type="submit" className="tac-button tac-button--primary" disabled={!friendId || sending}>
        {sending ? 'Надсилаємо…' : 'Надіслати запрошення'}
      </button>
      {sendError && <p className="error" role="alert">{sendError}</p>}
    </form>
  )
}
