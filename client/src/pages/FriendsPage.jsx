import { useEffect, useRef, useState } from 'react'
import { ClubLayout } from '../components/ClubLayout'
import { friendsApi } from '../api/friends'
import { Button } from '../components/Button'
import { UserCard } from '../components/UserCard'
import './FriendsPage.css'

const friendshipLabels = {
  friends: 'У друзях',
  request_sent: 'Заявку надіслано',
  request_received: 'Є вхідна заявка',
}

export function FriendsPage() {
  const [tab, setTab] = useState('friends')
  const [friends, setFriends] = useState([])
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] })
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  const searchController = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setListError('')
    Promise.all([friendsApi.list(controller.signal), friendsApi.requests(controller.signal)])
      .then(([list, pending]) => {
        if (!controller.signal.aborted) { setFriends(list); setRequests(pending) }
      })
      .catch(error => { if (!controller.signal.aborted) setListError(error.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [attempt])

  useEffect(() => () => searchController.current?.abort(), [])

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
      setAttempt(value => value + 1)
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
        {results.map(user => <UserCard key={user.id} user={user}>
          {user.friendshipStatus === 'none'
            ? <Button disabled={busy} onClick={() => act(() => friendsApi.invite(user.username), 'Заявку надіслано.')}>Додати в друзі</Button>
            : <span className="user-label">{friendshipLabels[user.friendshipStatus]}</span>}
        </UserCard>)}
      </section>}
      <div className="friends-tabs" aria-label="Списки гравців">
        <button aria-pressed={tab === 'friends'} onClick={() => setTab('friends')}>Мої друзі <span>{friends.length}</span></button>
        <button aria-pressed={tab === 'requests'} onClick={() => setTab('requests')}>Заявки <span>{requests.incoming.length + requests.outgoing.length}</span></button>
        <button type="button" className="friends-reload" disabled={loading || busy} onClick={() => setAttempt(value => value + 1)}>Оновити список</button>
      </div>
      {listError && <p className="error" role="alert">{listError}</p>}
      {loading ? <p role="status">Завантажуємо твою команду…</p> : !listError && <section key={tab} className="social-panel friends-list" aria-label={tab === 'friends' ? 'Мої друзі' : 'Заявки в друзі'}>
        {tab === 'friends' ? friends.length ? friends.map(user => <UserCard key={user.id} user={user}>
          <Button disabled={busy} onClick={() => { if (window.confirm(`Видалити ${user.username} з друзів?`)) act(() => friendsApi.remove(user.id), 'Гравця видалено з друзів.') }}>Видалити з друзів</Button>
        </UserCard>) : <div className="friends-empty"><span aria-hidden="true">＋</span><h2>Твоя команда починається тут</h2><p>Знайди друга за нікнеймом і надішли першу заявку.</p></div>
        : <><h2>Вхідні</h2>{!requests.incoming.length && <p className="user-label">Поки що немає вхідних заявок.</p>}
          {requests.incoming.map(item => <UserCard key={item.requestId} user={item.user}>
            <Button disabled={busy} onClick={() => act(() => friendsApi.accept(item.requestId), 'Тепер ви друзі!')}>Прийняти</Button>
            <Button disabled={busy} onClick={() => act(() => friendsApi.decline(item.requestId), 'Заявку відхилено.')}>Відхилити</Button>
          </UserCard>)}
          <h2>Надіслані</h2>{!requests.outgoing.length && <p className="user-label">Ти ще не надсилав заявок.</p>}
          {requests.outgoing.map(item => <UserCard key={item.requestId} user={item.user}>
            <Button disabled={busy} onClick={() => act(() => friendsApi.cancel(item.requestId), 'Заявку скасовано.')}>Скасувати заявку</Button>
          </UserCard>)}</>}
      </section>}
    </div></ClubLayout>
  )
}
