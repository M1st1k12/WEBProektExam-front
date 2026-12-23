import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { chatsApi } from '../api/chats'
import { useFriendNotifications } from '../notifications/NotificationsProvider'
import { GameInvite } from './GameInvite'
import '../styles/friend-chat.css'

const messageTime = new Intl.DateTimeFormat('uk-UA', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
})

function mergeMessages(existing, received) {
  const messages = new Map([...existing, ...received].map(message => [message.id, message]))
  return [...messages.values()].sort((a, b) => a.id.localeCompare(b.id))
}

function nearLatest(viewport) {
  return !viewport || viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 72
}

export function ChatConversation({ chatId, scope, name }) {
  const { subscribeToChat } = useFriendNotifications()
  const draftId = useId()
  const list = useRef(null)
  const latest = useRef(null)
  const older = useRef(null)
  const followLatest = useRef(true)
  const [history, setHistory] = useState({ messages: [], before: null, hasMore: false })
  const [loading, setLoading] = useState(true)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [animatedMessageId, setAnimatedMessageId] = useState(null)
  const { messages, before, hasMore } = history

  useLayoutEffect(() => {
    if (followLatest.current && list.current) list.current.scrollTop = list.current.scrollHeight
    followLatest.current = false
  }, [messages])

  useEffect(() => {
    async function refreshHistory() {
      latest.current?.abort()
      older.current?.abort()
      const controller = new AbortController()
      latest.current = controller
      setLoading(true)
      setLoadingOlder(false)
      setHistoryError('')
      try {
        const page = await chatsApi.history(scope, chatId, null, controller.signal)
        if (controller.signal.aborted) return
        followLatest.current = nearLatest(list.current)
        setHistory(current => {
          const first = page[0]?.id
          const last = page.at(-1)?.id
          const hasGap = page.length === chatsApi.pageSize && current.before
            && current.before < first && !page.some(message => current.messages.some(known => known.id === message.id))
          return {
            messages: mergeMessages(hasGap ? current.messages.filter(message => message.id > last) : current.messages, page),
            before: hasGap ? first : current.before || first,
            hasMore: (!current.before || hasGap) ? page.length === chatsApi.pageSize : current.hasMore,
          }
        })
      } catch (error) {
        if (!controller.signal.aborted) setHistoryError(error.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    const unsubscribe = subscribeToChat({
      chatId,
      scope,
      onConnected: refreshHistory,
      onMessage(message) {
        followLatest.current = nearLatest(list.current)
        setAnimatedMessageId(message.id)
        setHistory(current => ({ ...current, messages: mergeMessages(current.messages, [message]) }))
      },
    })
    void refreshHistory()
    return () => {
      unsubscribe()
      latest.current?.abort()
      older.current?.abort()
    }
  }, [attempt, chatId, scope, subscribeToChat])

  async function loadOlder() {
    if (loading || loadingOlder || !before) return
    const controller = new AbortController()
    older.current = controller
    setLoadingOlder(true)
    setHistoryError('')
    try {
      const page = await chatsApi.history(scope, chatId, before, controller.signal)
      if (controller.signal.aborted) return
      setHistory(current => ({
        messages: mergeMessages(current.messages, page),
        before: page[0]?.id || before,
        hasMore: page.length === chatsApi.pageSize,
      }))
    } catch (error) {
      if (!controller.signal.aborted) setHistoryError(error.message)
    } finally {
      if (!controller.signal.aborted) setLoadingOlder(false)
    }
  }

  async function send(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || sending) return
    setSending(true)
    setSendError('')
    try {
      const message = await chatsApi.send(scope, chatId, text)
      followLatest.current = true
      setAnimatedMessageId(message.id)
      setHistory(current => ({ ...current, messages: mergeMessages(current.messages, [message]) }))
      setDraft(current => current === draft ? '' : current)
    } catch (error) {
      setSendError(error.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <div className="friend-chat-history" ref={list} role="region" aria-label="Історія повідомлень" tabIndex={0}>
        {hasMore && (
          <button type="button" className="social-button social-button--subtle friend-chat-older" disabled={loading || loadingOlder} onClick={loadOlder}>
            {loadingOlder ? 'Завантажуємо…' : 'Попередні повідомлення'}
          </button>
        )}
        {historyError && (
          <div className="friend-chat-history-error">
            <p className="error" role="alert">{historyError}</p>
            <button type="button" className="social-button social-button--subtle" disabled={loading} onClick={() => setAttempt(value => value + 1)}>Оновити історію</button>
          </div>
        )}
        {loading && !messages.length && <p className="friend-chat-empty" role="status">Завантажуємо історію…</p>}
        {!loading && !historyError && !messages.length && <p className="friend-chat-empty">Поки що тут тихо. Напиши першим!</p>}
        <ol className="friend-chat-messages">
          {messages.map(message => (
            <li
              className={message.mine ? 'friend-chat-message friend-chat-message--mine' : 'friend-chat-message'}
              data-arriving={message.id === animatedMessageId || undefined}
              key={message.id}
            >
              {message.kind === 'invite' ? <GameInvite message={message} /> : <p>{message.text}</p>}
              <time dateTime={message.createdAt} aria-label={`${message.mine ? 'Ти' : name}, ${messageTime.format(new Date(message.createdAt))}`}>
                {messageTime.format(new Date(message.createdAt))}
              </time>
            </li>
          ))}
        </ol>
      </div>
      <form className="friend-chat-compose" onSubmit={send} aria-busy={sending}>
        <label htmlFor={draftId}>Повідомлення</label>
        <textarea
          id={draftId}
          rows={2}
          maxLength={1000}
          value={draft}
          onChange={event => setDraft(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              event.currentTarget.form.requestSubmit()
            }
          }}
        />
        {sendError && <p className="error" role="alert">{sendError}</p>}
        <button type="submit" className="social-button social-button--primary" disabled={sending || !draft.trim()}>
          {sending ? 'Надсилаємо…' : 'Надіслати'}
        </button>
      </form>
    </>
  )
}
