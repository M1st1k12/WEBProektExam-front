import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { chatsApi } from '../api/chats'
import { roomsApi, roomUrl } from '../api/rooms'
import { useFriendNotifications } from '../notifications/NotificationsProvider'
import { RoomInviteForm } from './RoomInviteForm'

export function OnlineLobby({ game, authenticated, restoring, modesUrl, routeState }) {
  return (
    <div className="tac-online">
      <div className="tac-online-hero">
        <img src={`/art/${game.art}.webp`} alt="" width="1440" height="810" />
        <div className="tac-online-heading">
          <p>{game.title}</p>
          <h1 id="tac-title">З другом</h1>
          <Link to={modesUrl} state={routeState} className="tac-button">Змінити режим</Link>
        </div>
      </div>
      {restoring ? <p className="tac-online-panel" role="status">Відновлюємо сесію…</p> : authenticated ? <FriendLobby key={game.roomType} gameType={game.roomType} /> : (
        <div className="tac-online-panel tac-online-login">
          <p>Увійди, щоб запросити друга до гри.</p>
          <Link to="/login" state={{ resumeFriendGame: game.slug }} className="tac-button tac-button--primary">Увійти</Link>
        </div>
      )}
    </div>
  )
}

function FriendLobby({ gameType }) {
  const navigate = useNavigate()
  const { subscribeToRoom } = useFriendNotifications()
  const [rooms, setRooms] = useState(null)
  const [listError, setListError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [createdRoom, setCreatedRoom] = useState(null)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    let activeRequest
    function refreshRooms() {
      activeRequest?.abort()
      activeRequest = new AbortController()
      const { signal } = activeRequest
      roomsApi.active(signal)
        .then(items => {
          if (signal.aborted) return
          setRooms(items.filter(room => room.gameType === gameType))
          setListError('')
        })
        .catch(error => { if (!signal.aborted) setListError(error.message) })
    }
    const unsubscribe = subscribeToRoom({
      onConnected: refreshRooms,
      onUpdate(room) { if (room.gameType === gameType) refreshRooms() },
    })
    refreshRooms()
    return () => {
      mounted.current = false
      activeRequest?.abort()
      unsubscribe()
    }
  }, [attempt, gameType, subscribeToRoom])

  async function invite(friend) {
    const room = createdRoom || await roomsApi.create(gameType)
    if (!mounted.current) return
    setCreatedRoom(room)
    try {
      await chatsApi.invite(friend.id, room.id)
    } catch (error) {
      if (error.status === 404 || error.status === 409) {
        const current = await roomsApi.get(room.id).catch(() => null)
        if (current?.status !== 'waiting') setCreatedRoom(null)
      }
      throw error
    }
    if (mounted.current) navigate(roomUrl(room.id), { state: { invited: friend.username } })
  }

  return (
    <div className="tac-online-grid">
      <section className="tac-online-panel" aria-labelledby="tac-invite-title">
        <h2 id="tac-invite-title">Запросити друга</h2>
        <p>Запрошення прийде в особистий чат.</p>
        <RoomInviteForm onInvite={invite} variant="cards" />
        {createdRoom && <Link to={roomUrl(createdRoom.id)} className="tac-button">Відкрити створену кімнату</Link>}
      </section>
      <section className="tac-online-panel tac-active" aria-labelledby="tac-active-title">
        <h2 id="tac-active-title">Активні кімнати</h2>
        {listError && (
          <div className="tac-online-stack">
            <p className="error" role="alert">{listError}</p>
            <button type="button" className="tac-button" onClick={() => setAttempt(value => value + 1)}>Оновити кімнати</button>
          </div>
        )}
        {!rooms && !listError && <p role="status">Шукаємо активні кімнати…</p>}
        {!listError && rooms?.length === 0 && <p className="tac-empty-rooms">Поки немає активних кімнат. Надішли запрошення, щоб почати гру.</p>}
        {rooms?.length > 0 && (
          <ul>
            {rooms.map(room => {
              const playing = room.status === 'playing'
              const turn = playing && room.yourTurn
              return (
                <li key={room.id}>
                  <Link to={roomUrl(room.id)} className="tac-room-entry">
                    <strong className="tac-room-name">{room.opponent?.username ? `Матч з @${room.opponent.username}` : 'Твоя кімната'}</strong>
                    <span className="tac-room-status" data-your-turn={turn || undefined}>
                      {playing ? (turn ? 'Твій хід' : 'Хід суперника') : 'Очікує суперника'}
                    </span>
                    <span className="tac-room-action">
                      {playing ? 'Продовжити' : 'Відкрити'}
                      <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
