import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { friendsApi } from '../api/friends'
import { getAccessToken } from '../auth/session'
import '../styles/notifications.css'

const NotificationsContext = createContext(null)
const requestsUrl = '/friends?tab=requests'

export function useFriendNotifications() {
  return useContext(NotificationsContext)
}

function FriendRequestToast({ username, displayName, onDismiss }) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (hovered || focused) return
    const timeout = setTimeout(onDismiss, 9000)
    return () => clearTimeout(timeout)
  }, [hovered, focused, onDismiss])

  return (
    <div
      className="notifications-toast"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <div className="notifications-toast-sender">
        <span className="notifications-toast-avatar" aria-hidden="true">{Array.from(displayName).slice(0, 2).join('').toLocaleUpperCase('uk-UA')}</span>
        <div className="notifications-toast-identity">
          <p>Заявка в друзі</p>
          <strong>{displayName}</strong>
          {displayName !== username && <span>@{username}</span>}
        </div>
      </div>
      <button className="notifications-toast-close" type="button" aria-label="Закрити сповіщення" onClick={onDismiss}>×</button>
      <Link className="notifications-toast-link" to={requestsUrl} onClick={onDismiss}>
        Переглянути заявку <span aria-hidden="true">→</span>
      </Link>
    </div>
  )
}

export function NotificationsProvider({ authenticated, children }) {
  const [incoming, setIncoming] = useState([])
  const [incomingError, setIncomingError] = useState('')
  const [incomingLoading, setIncomingLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const request = useRef(null)
  const dismissToast = useCallback(() => setToast(null), [])
  const toastName = toast?.user.displayName?.trim() || toast?.user.username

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
      return
    }

    let active = true
    let retryTimer
    let retryDelay = 4_000
    const seen = new Set()
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/notifications', { accessTokenFactory: getAccessToken })
      .configureLogging(LogLevel.None)
      .withAutomaticReconnect()
      .build()

    async function start() {
      if (!active) return
      try {
        await connection.start()
        if (!active) return
        retryDelay = 4_000
        void refreshIncoming()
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
      setToast(item)
      void refreshIncoming()
    })

    connection.onreconnected(() => { if (active) void refreshIncoming() })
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
    <NotificationsContext.Provider value={{ incoming, incomingError, incomingLoading, refreshIncoming }}>
      {children}
      {authenticated && (
        <aside className="notifications-dock" aria-label="Сповіщення">
          <span className="notifications-announcement" role="status">{toast && `Нова заявка в друзі від ${toastName}`}</span>
          {toast && (
            <FriendRequestToast
              key={toast.requestId}
              username={toast.user.username}
              displayName={toastName}
              onDismiss={dismissToast}
            />
          )}
          <Link className="notifications-bell" to={requestsUrl} onClick={dismissToast}
            aria-label={`Заявки в друзі: ${incoming.length}`}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
              strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10M10 21h4" />
            </svg>
            {incoming.length > 0 && <span aria-hidden="true">{incoming.length}</span>}
          </Link>
        </aside>
      )}
    </NotificationsContext.Provider>
  )
}
