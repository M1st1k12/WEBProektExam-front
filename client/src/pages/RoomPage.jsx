import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { chatsApi } from '../api/chats'
import { roomsApi } from '../api/rooms'
import { friendGameUrl, games } from '../catalog/games'
import { Brand } from '../components/Brand'
import { ChatConversation } from '../components/ChatConversation'
import { boardGames } from '../games/boardGames'
import { MatchPlayer } from '../games/MatchPlayer'
import { RoomInviteForm } from '../games/RoomInviteForm'
import { useFriendNotifications } from '../notifications/NotificationsProvider'
import '../styles/library.css'
import '../games/tic-tac-toe/tic-tac-toe.css'

export function RoomPage() {
  const { id } = useParams()
  return <OnlineRoom key={id} id={id} />
}

function OnlineRoom({ id }) {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { subscribeToRoom } = useFriendNotifications()
  const request = useRef(null)
  const pendingAction = useRef(false)
  const [match, setMatch] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [showInvite, setShowInvite] = useState(false)
  const [invited, setInvited] = useState(state?.invited || '')
  const room = match?.room
  const game = room && games.find(item => item.roomType && item.roomType === room.gameType)
  const boardGame = game && boardGames[game.roomType]
  const Board = boardGame?.Board
  const lobbyUrl = friendGameUrl(game?.slug) || '/catalog'
  const status = room && roomStatus(room)

  const updateRoom = useCallback(next => {
    setLoadError('')
    setMatch(current => {
      if (current && next.version <= current.room.version) return current
      const lastMove = current && next.version === current.room.version + 1
        ? next.board.findIndex((mark, cell) => mark && mark !== current.room.board[cell])
        : -1
      return { room: next, lastMove }
    })
  }, [])

  const refresh = useCallback(async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setLoadError('')
    try {
      const next = await roomsApi.get(id, controller.signal)
      if (!controller.signal.aborted) updateRoom(next)
    } catch (error) {
      if (!controller.signal.aborted) {
        setLoadError(error.message)
        if (error.status === 404) setMatch(null)
      }
    }
  }, [id, updateRoom])

  useEffect(() => {
    const unsubscribe = subscribeToRoom({ roomId: id, onUpdate: updateRoom, onConnected: refresh })
    void refresh()
    return () => {
      unsubscribe()
      request.current?.abort()
    }
  }, [id, refresh, subscribeToRoom, updateRoom])

  async function act(action, leaving = false) {
    if (pendingAction.current) return
    pendingAction.current = true
    setBusy(true)
    setActionError('')
    try {
      const next = await action()
      if (request.current?.signal.aborted) return
      if (leaving) navigate(lobbyUrl, { replace: true })
      else updateRoom(next)
    } catch (error) {
      if (request.current?.signal.aborted) return
      setActionError(error.message)
      await refresh()
    } finally {
      pendingAction.current = false
      setBusy(false)
    }
  }

  function invite(friend) {
    return chatsApi.invite(friend.id, id).then(() => {
      setInvited(friend.username)
      setShowInvite(false)
    })
  }

  return (
    <main className="game-detail game-detail--room">
      <header>
        <Brand />
        <Link to={lobbyUrl} className="library-secondary game-detail-back">
          <span aria-hidden="true">←</span> {game ? 'До кімнат' : 'До списку ігор'}
        </Link>
      </header>
      <div className="game-room-layout" data-chat={room ? '' : undefined}>
        <section className="tac-game" aria-labelledby="tac-room-title">
          <div className="tac-play">
            <h1 id="tac-room-title">{game?.title || 'Ігрова кімната'}</h1>
            {loadError && (
              <div className="tac-online-stack">
                <p className="error" role="alert">{loadError}</p>
                <button type="button" className="tac-button" onClick={refresh}>Оновити кімнату</button>
              </div>
            )}
            {!room && !loadError && <p role="status">Завантажуємо кімнату…</p>}
            {room && !Board && <p className="error" role="alert">Ця гра поки недоступна.</p>}
            {room && Board && (
              <div className="tac-match">
                <div className="tac-match-side">
                  <p className="tac-mode-label">З другом</p>
                  <p className="tac-state" role="status"><span key={status}>{status}</span></p>
                  {room.status === 'waiting' ? (
                    <div className="tac-online-stack">
                      {invited && <p>Запрошення надіслано: <strong>@{invited}</strong>.</p>}
                      {showInvite
                        ? <RoomInviteForm onInvite={invite} />
                        : <button type="button" className="tac-button" onClick={() => setShowInvite(true)}>Запросити друга</button>}
                    </div>
                  ) : (
                    <div className="tac-players" aria-label="Гравці">
                      <MatchPlayer name="Ти" mark={room.yourMark} active={room.yourTurn} gameType={room.gameType} />
                      <MatchPlayer name={room.opponent?.username || 'Суперник'} mark={room.opponent?.mark} active={room.status === 'playing' && !room.yourTurn} gameType={room.gameType} />
                    </div>
                  )}
                </div>
                <div className="tac-arena">
                  <Board board={room.board} winLine={room.winLine || undefined} lastMove={match.lastMove}
                    canPlay={room.status === 'playing' && room.yourTurn && !busy && !loadError}
                    onMove={position => void act(() => roomsApi.move(id, { [boardGame.moveField]: position }))} />
                </div>
                <div className="tac-match-actions tac-room-actions">
                  {actionError && <p className="error" role="alert">{actionError}</p>}
                  {room.status === 'finished' ? (
                    <Link to={lobbyUrl} className="tac-button tac-button--primary">Нова партія</Link>
                  ) : confirmLeave && room.status === 'playing' ? (
                    <>
                      <p>Вихід зарахується як поразка.</p>
                      <button type="button" className="tac-button" disabled={busy} onClick={() => setConfirmLeave(false)}>Залишитися</button>
                      <button type="button" className="tac-button" disabled={busy} onClick={() => void act(() => roomsApi.leave(id), true)}>Здатися й вийти</button>
                    </>
                  ) : (
                    <button type="button" className="tac-button" disabled={busy} onClick={() => {
                      if (room.status === 'playing') setConfirmLeave(true)
                      else void act(() => roomsApi.leave(id), true)
                    }}>Вийти з кімнати</button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
        {room && (
          <section className="room-chat" aria-labelledby="room-chat-title">
            <header className="friend-chat-header">
              <h2 id="room-chat-title">Чат кімнати</h2>
            </header>
            <ChatConversation chatId={id} scope="room" name={room.opponent?.username || 'Суперник'} />
          </section>
        )}
      </div>
    </main>
  )
}

function roomStatus(room) {
  if (room.status === 'waiting') return 'Чекаємо на суперника'
  if (room.status === 'playing') return room.yourTurn ? 'Твій хід' : 'Хід суперника'
  if (room.endReason === 'forfeit') return room.result === 'win' ? 'Суперник здався' : 'Ти здався'
  if (room.result === 'win') return 'Ти переміг!'
  return room.result === 'draw' ? 'Нічия' : 'Суперник переміг'
}
