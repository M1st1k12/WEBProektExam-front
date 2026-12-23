import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { friendsApi } from '../api/friends'
import { getAccessToken } from '../auth/session'
import { useJoinRoom } from '../games/useJoinRoom'
import '../styles/notifications.css'

const NotificationsContext = createContext(null)
const requestsUrl = '/friends?tab=requests'

export function useFriendNotifications() {
  return useContext(NotificationsContext)
}

function NotificationToast({ toast, onDismiss, onJoined }) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const { join, joining, expired, error } = useJoinRoom(toast.roomId, toast.expiresAt, () => onJoined(toast))

  useEffect(() => {
    if (hovered || focused || joining) return
    const timeout = setTimeout(onDismiss, 9000)
    return () => clearTimeout(timeout)
  }, [hovered, focused, joining, onDismiss])

  return (
    <div
      className={`notifications-toast notifications-toast--${toast.kind}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <div className="notifications-toast-sender">
        <span className="notifications-toast-avatar" aria-hidden="true">{Array.from(toast.name).slice(0, 2).join('').toLocaleUpperCase('uk-UA')}</span>
        <div className="notifications-toast-identity">
          <p>{toast.title}</p>
          <strong>{toast.name}</strong>
          {toast.gameName && <span>{toast.gameName}</span>}
          {toast.username && toast.name !== toast.username && <span>@{toast.username}</span>}
        </div>
      </div>
      <button className="notifications-toast-close" type="button" aria-label="Закрити сповіщення" onClick={onDismiss}>×</button>
      {toast.roomId ? (
        <div className="notifications-invite-actions">
          <button type="button" className="notifications-toast-link" disabled={joining || expired} onClick={join}>
            {expired ? 'Термін запрошення минув' : joining ? 'Приєднуємося…' : 'Приєднатися'}
            {!expired && !joining && <span aria-hidden="true">→</span>}
          </button>
          {error && <p className="error" role="alert">{error}</p>}
          <Link className="notifications-invite-chat" to={toast.url} onClick={onDismiss}>Відкрити чат</Link>
        </div>
      ) : (
        <Link className="notifications-toast-link" to={toast.url} onClick={onDismiss}>
          {toast.action} <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  )
}

export function NotificationsProvider({ authenticated, children }) {
  const { pathname, search } = useLocation()
  const [incoming, setIncoming] = useState([])
  const [incomingError, setIncomingError] = useState('')
  const [incomingLoading, setIncomingLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [unreadChats, setUnreadChats] = useState({})
  const request = useRef(null)
  const chatListeners = useRef(new Set())
  const roomListeners = useRef(new Set())
  const knownRooms = useRef(new Set())
  const dismissToast = useCallback(() => setToast(null), [])
  function markInviteRead(invite) {
    setToast(current => current?.id === invite.id && current.roomId === invite.roomId ? null : current)
    setUnreadChats(current => {
      const count = current[invite.chatId]
      if (!count) return current
      const next = { ...current }
      if (count === 1) delete next[invite.chatId]
      else next[invite.chatId] = count - 1
      return next
    })
  }
  const chatIsOpen = pathname === '/friends' && new URLSearchParams(search).has('chat')
  const visibleToast = chatIsOpen && toast?.kind === 'message' ? null : toast
  const subscribeToChat = useCallback(listener => {
    chatListeners.current.add(listener)
    if (listener.scope === 'room') {
      knownRooms.current.add(listener.chatId)
      return () => chatListeners.current.delete(listener)
    }
    setUnreadChats(current => {
      if (!current[listener.chatId]) return current
      const next = { ...current }
      delete next[listener.chatId]
      return next
    })
    setToast(current => current?.chatId === listener.chatId ? null : current)
    return () => chatListeners.current.delete(listener)
  }, [])
  const subscribeToRoom = useCallback(listener => {
    roomListeners.current.add(listener)
    return () => roomListeners.current.delete(listener)
  }, [])

  const refreshIncoming = useCallback(async () => {
    if (!authenticated) return
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setIncomingLoading(true)
    setIncomingError('')
    try {
      const list = await friendsApi.incoming(controller.signal)
      if (!controller.signal.aborted) setIncoming(list)
    } catch (error) {
      if (!controller.signal.aborted) setIncomingError(error.message)
    } finally {
      if (!controller.signal.aborted) setIncomingLoading(false)
    }
  }, [authenticated])

  useEffect(() => {
    if (!authenticated) {
      setIncoming([])
      setIncomingError('')
      setIncomingLoading(true)
      setToast(null)
      setUnreadChats({})
      knownRooms.current.clear()
      return
    }

    let active = true
    let retryTimer
    let retryDelay = 4_000
    const seen = new Set()
    const seenMessages = new Set()
    const knownFriends = new Set()
    let checkingFriends
    let noticeSequence = 0
    let displayedSequence = 0
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/notifications', { accessTokenFactory: getAccessToken })
      .configureLogging(LogLevel.None)
      .withAutomaticReconnect()
      .build()

    function syncAfterConnect() {
      void refreshIncoming()
      chatListeners.current.forEach(listener => listener.onConnected())
      roomListeners.current.forEach(listener => listener.onConnected())
    }

    async function start() {
      if (!active) return
      try {
        await connection.start()
        if (!active) return
        retryDelay = 4_000
        syncAfterConnect()
      } catch {
        if (!active) return
        retryTimer = setTimeout(start, retryDelay)
        retryDelay = Math.min(retryDelay * 2, 30_000)
      }
    }

    connection.on('FriendRequestReceived', item => {
      if (!active || !item?.requestId || !item.user?.username || seen.has(item.requestId)) return
      seen.add(item.requestId)
      setIncoming(current => [item, ...current.filter(row => row.requestId !== item.requestId)])
      displayedSequence = ++noticeSequence
      setToast({
        kind: 'request',
        id: item.requestId,
        title: 'Заявка в друзі',
        name: item.user.displayName?.trim() || item.user.username,
        username: item.user.username,
        url: requestsUrl,
        action: 'Переглянути заявку',
      })
      void refreshIncoming()
    })

    async function isFriendChat(id) {
      if (knownFriends.has(id)) return true
      checkingFriends ??= friendsApi.list()
        .then(friends => friends.forEach(friend => knownFriends.add(friend.id)))
        .catch(() => {})
        .finally(() => { checkingFriends = undefined })
      await checkingFriends
      return knownFriends.has(id)
    }

    function deliverMessage(message) {
      const listeners = [...chatListeners.current].filter(listener => listener.chatId === message.chatId)
      listeners.forEach(listener => listener.onMessage(message))
      return listeners.length > 0
    }

    connection.on('MessageReceived', async message => {
      if (!active || !message?.id || !message.chatId || seenMessages.has(message.id)) return
      seenMessages.add(message.id)
      if (seenMessages.size > 500) seenMessages.delete(seenMessages.values().next().value)

      if (deliverMessage(message) || message.mine || knownRooms.current.has(message.chatId)) return
      const invite = message.kind === 'invite'
      const sequence = ++noticeSequence
      if (!invite) {
        // The hub uses the same event for private and room text.
        if (!(await isFriendChat(message.chatId)) || !active || deliverMessage(message)) return
      }

      setUnreadChats(current => ({ ...current, [message.chatId]: (current[message.chatId] || 0) + 1 }))
      if (sequence < displayedSequence) return
      displayedSequence = sequence
      setToast({
        kind: 'message',
        id: message.id,
        chatId: message.chatId,
        title: invite ? 'Запрошення до гри' : 'Нове повідомлення',
        name: message.sender?.username || 'Друг',
        url: `/friends?${new URLSearchParams({ chat: message.chatId })}`,
        action: invite ? 'Переглянути запрошення' : 'Відкрити чат',
        roomId: invite ? message.invite?.roomId : null,
        gameName: invite ? message.invite?.gameName : null,
        expiresAt: message.expiresAt,
      })
    })
    connection.on('RoomUpdated', room => {
      if (!active || !room?.id) return
      knownRooms.current.add(room.id)
      roomListeners.current.forEach(listener => {
        if (!listener.roomId || listener.roomId === room.id) listener.onUpdate(room)
      })
    })
    connection.onreconnected(() => { if (active) syncAfterConnect() })
    connection.onclose(() => {
      if (active) retryTimer = setTimeout(start, retryDelay)
    })
    void refreshIncoming()
    void start()

    return () => {
      active = false
      clearTimeout(retryTimer)
      request.current?.abort()
      void connection.stop().catch(() => {})
    }
  }, [authenticated, refreshIncoming])

  return (
    <NotificationsContext.Provider value={{ incoming, incomingError, incomingLoading, refreshIncoming, subscribeToChat, subscribeToRoom, unreadChats }}>
      {children}
      {authenticated && (
        <aside className="notifications-dock" aria-label="Сповіщення">
          <span className="notifications-announcement" role="status">{visibleToast && `${visibleToast.title} від ${visibleToast.name}`}</span>
          {visibleToast && (
            <NotificationToast
              key={`${visibleToast.kind}:${visibleToast.id}`}
              toast={visibleToast}
              onDismiss={dismissToast}
              onJoined={markInviteRead}
            />
          )}
          <Link className="notifications-bell" to={requestsUrl} onClick={dismissToast}
            aria-label={`Заявки в друзі: ${incoming.length}`}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
              strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10M10 21h4" />
            </svg>
            {incoming.length > 0 && <span aria-hidden="true" key={incoming.length}>{incoming.length}</span>}
          </Link>
        </aside>
      )}
    </NotificationsContext.Provider>
  )
}
