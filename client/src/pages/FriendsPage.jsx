import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClubLayout } from '../components/ClubLayout'
import { friendsApi } from '../api/friends'
import { Button } from '../components/Button'
import { Player, UserCard } from '../components/UserCard'
import { FriendChatDialog } from '../components/FriendChatDialog'
import { useFriendNotifications } from '../notifications/NotificationsProvider'
import './FriendsPage.css'

const friendshipLabels = {
  friends: 'У друзях',
  request_sent: 'Заявку надіслано',
  request_received: 'Є вхідна заявка',
}

const requestDate = new Intl.DateTimeFormat('uk-UA', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

function RequestGroup({ direction, requests, loading, error, busy, onAction }) {
  const isIncoming = direction === 'incoming'
  const titleId = `friend-requests-${direction}`

  return (
    <section className={`social-panel request-group request-group--${direction}`} aria-labelledby={titleId} aria-busy={loading}>
      <header className="request-group-header">
        <h2 id={titleId}>{isIncoming ? 'Вхідні' : 'Надіслані'}</h2>
        <span className="request-count" key={requests.length}>{requests.length}</span>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {loading && !requests.length && <p className="request-empty" role="status">Завантажуємо заявки…</p>}
      {!loading && !error && !requests.length && (
        <p className="request-empty">{isIncoming ? 'Нових заявок поки немає.' : 'Знайди гравця за нікнеймом, щоб надіслати заявку.'}</p>
      )}
      {requests.length > 0 && (
        <ul className="request-list">
          {requests.map(({ requestId, user, createdAt }) => {
            const date = createdAt && new Date(createdAt)
            const name = user.displayName?.trim() || user.username
            return (
              <li className="request-card" key={requestId}>
                <Player
                  user={user}
                  name={name}
                  linked
                  color={isIncoming ? 'teal' : 'violet'}
                  caption={name === user.username ? null : `@${user.username}`}
                />
                <div className="request-meta">
                  {!isIncoming && <span className="request-status">Очікує відповіді</span>}
                  {date && Number.isFinite(date.getTime()) && <time dateTime={date.toISOString()}>{requestDate.format(date)}</time>}
                </div>
                <div className="request-actions">
                  {isIncoming ? (
                    <>
                      <Button className="social-button social-button--primary" disabled={busy} onClick={() => onAction(() => friendsApi.accept(requestId), 'Тепер ви друзі!')}>Прийняти</Button>
                      <Button className="social-button social-button--subtle" disabled={busy} onClick={() => onAction(() => friendsApi.decline(requestId), 'Заявку відхилено.')}>Відхилити</Button>
                    </>
                  ) : (
                    <Button className="social-button social-button--subtle" disabled={busy} onClick={() => onAction(() => friendsApi.cancel(requestId), 'Заявку скасовано.')}>Скасувати заявку</Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function RemoveFriendDialog({ user, onDecision }) {
  const dialog = useRef(null)
  const cancel = useRef(null)

  useLayoutEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
    cancel.current.focus()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="friends-remove-dialog"
      aria-labelledby="remove-friend-title"
      aria-describedby="remove-friend-description"
      onClose={event => onDecision(event.currentTarget.returnValue === 'remove')}
    >
      <h2 id="remove-friend-title">Видалити з друзів?</h2>
      <p id="remove-friend-description">
        <strong>{user.username}</strong> зникне з твого списку друзів. Щоб додати знову, потрібно надіслати нову заявку.
      </p>
      <form method="dialog" className="friends-remove-actions">
        <button ref={cancel} type="submit" className="social-button social-button--subtle" value="cancel">Скасувати</button>
        <button type="submit" className="social-button friends-remove-confirm" value="remove">Видалити</button>
      </form>
    </dialog>
  )
}

export function FriendsPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'requests' ? 'requests' : 'friends'
  const chatId = tab === 'friends' ? params.get('chat') : null
  const { incoming, incomingError, incomingLoading, refreshIncoming, unreadChats } = useFriendNotifications()
  const [friends, setFriends] = useState([])
  const [outgoing, setOutgoing] = useState([])
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(true)
  const [outgoingLoading, setOutgoingLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const [outgoingError, setOutgoingError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [friendToRemove, setFriendToRemove] = useState(null)
  const searchController = useRef(null)
  const chatFriend = chatId ? friends.find(user => user.id === chatId) : null

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setOutgoingLoading(true)
    setListError('')
    setOutgoingError('')
    friendsApi.list(controller.signal)
      .then(list => { if (!controller.signal.aborted) setFriends(list) })
      .catch(error => { if (!controller.signal.aborted) setListError(error.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    friendsApi.outgoing(controller.signal)
      .then(list => { if (!controller.signal.aborted) setOutgoing(list) })
      .catch(error => { if (!controller.signal.aborted) setOutgoingError(error.message) })
      .finally(() => { if (!controller.signal.aborted) setOutgoingLoading(false) })
    return () => controller.abort()
  }, [attempt])

  useEffect(() => () => searchController.current?.abort(), [])

  function setTab(next) {
    setParams(previous => {
      const updated = new URLSearchParams(previous)
      if (next === 'requests') updated.set('tab', 'requests')
      else updated.delete('tab')
      return updated
    })
  }

  function setChat(friendId) {
    setParams(previous => {
      const updated = new URLSearchParams(previous)
      if (friendId) updated.set('chat', friendId)
      else updated.delete('chat')
      return updated
    }, { replace: !friendId })
  }

  function refreshLists() {
    setAttempt(value => value + 1)
    void refreshIncoming()
  }

  async function search(event) {
    event.preventDefault()
    if (query.trim().length < 2) return
    searchController.current?.abort()
    const controller = new AbortController()
    searchController.current = controller
    setSearching(true)
    setError('')
    setResults(null)
    try { setResults(await friendsApi.search(query.trim(), controller.signal)) }
    catch (error) { if (!controller.signal.aborted) setError(error.message) }
    finally { if (!controller.signal.aborted) setSearching(false) }
  }

  async function act(action, message) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(message)
      setResults(null)
      refreshLists()
    } catch (error) { setError(error.message) }
    finally { setBusy(false) }
  }

  return (
    <ClubLayout><div className="friends-page social-screen"><header className="social-heading"><h1>Друзі</h1></header>
      <section className="social-panel friends-search" aria-labelledby="search-title">
        <h2 id="search-title">Знайди своїх</h2>
        <form onSubmit={search}>
          <label className="field" htmlFor="friend-query">Нікнейм гравця
            <input id="friend-query" value={query} onChange={event => setQuery(event.target.value)} minLength={2} maxLength={50} required placeholder="Введи хоча б 2 символи" />
          </label>
          <Button type="submit" disabled={searching || busy}>{searching ? 'Шукаємо…' : 'Знайти гравця'}</Button>
        </form>
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {results !== null && <section className="social-panel friends-results" aria-label="Результати пошуку">
        <h2>Результати пошуку</h2>
        {!results.length && <p>Гравців не знайдено. Перевір нікнейм.</p>}
        {results.map(user => {
          const status = incoming.some(item => item.user.id === user.id) ? 'request_received' : user.friendshipStatus
          return (
            <UserCard key={user.id} user={user}>
              {status === 'none'
                ? <Button disabled={busy} onClick={() => act(() => friendsApi.invite(user.username), 'Заявку надіслано.')}>Додати в друзі</Button>
                : <span className="user-label">{friendshipLabels[status]}</span>}
            </UserCard>
          )
        })}
      </section>}
      <div className="friends-tabs" aria-label="Списки гравців">
        <button aria-pressed={tab === 'friends'} onClick={() => setTab('friends')}>Мої друзі <span>{friends.length}</span></button>
        <button aria-pressed={tab === 'requests'} onClick={() => setTab('requests')}>Заявки <span>{incoming.length + outgoing.length}</span></button>
        <button type="button" className="friends-reload" disabled={loading || busy || (tab === 'requests' && (incomingLoading || outgoingLoading))} onClick={refreshLists}>Оновити список</button>
      </div>
      {tab === 'friends' ? (
        loading ? <p role="status">Завантажуємо твою команду…</p> :
        listError ? <p className="error" role="alert">{listError}</p> : (
          <section className="social-panel friends-list" aria-label="Мої друзі">
            {friends.length ? friends.map(user => (
              <UserCard key={user.id} user={user}>
                <Button className="social-button social-button--primary" onClick={() => setChat(user.id)}>
                  Написати
                  {unreadChats[user.id] > 0 && (
                    <span className="friend-chat-unread" key={unreadChats[user.id]} aria-label={`Нових повідомлень: ${unreadChats[user.id]}`}>{unreadChats[user.id]}</span>
                  )}
                </Button>
                <Button className="social-button social-button--subtle" disabled={busy} onClick={() => setFriendToRemove(user)}>Видалити з друзів</Button>
              </UserCard>
            )) : <div className="friends-empty"><span aria-hidden="true">＋</span><h2>Твоя команда починається тут</h2><p>Знайди друга за нікнеймом і надішли першу заявку.</p></div>}
          </section>
        )
      ) : (
        <div className="request-groups">
          <RequestGroup direction="incoming" requests={incoming} loading={incomingLoading} error={incomingError} busy={busy || incomingLoading} onAction={act} />
          <RequestGroup direction="outgoing" requests={outgoing} loading={outgoingLoading} error={outgoingError} busy={busy || outgoingLoading} onAction={act} />
        </div>
      )}
      {friendToRemove && (
        <RemoveFriendDialog user={friendToRemove} onDecision={confirmed => {
          setFriendToRemove(null)
          if (confirmed) void act(() => friendsApi.remove(friendToRemove.id), 'Гравця видалено з друзів.')
        }} />
      )}
      {chatFriend && <FriendChatDialog key={chatFriend.id} friend={chatFriend} onClose={() => setChat(null)} />}
      {chatId && !chatFriend && !loading && !listError && (
        <p className="error" role="status">Цей чат недоступний. Перевір, чи користувач ще у списку друзів.</p>
      )}
    </div></ClubLayout>
  )
}
