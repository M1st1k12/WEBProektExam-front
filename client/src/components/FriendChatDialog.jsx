import { useLayoutEffect, useRef } from 'react'
import { ChatConversation } from './ChatConversation'
import { Player } from './UserCard'

export function FriendChatDialog({ friend, onClose }) {
  const dialog = useRef(null)
  const name = friend.displayName?.trim() || friend.username

  useLayoutEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="friend-chat" aria-labelledby="friend-chat-title" onClose={onClose}>
      <header className="friend-chat-header">
        <div>
          <h2 id="friend-chat-title">Переписка</h2>
          <Player user={friend} name={name} caption={name === friend.username ? null : `@${friend.username}`} color="teal" />
        </div>
        <button type="button" className="social-button social-button--subtle friend-chat-close" aria-label="Закрити чат" onClick={() => dialog.current.close()} autoFocus>×</button>
      </header>
      <ChatConversation chatId={friend.id} scope="friend" name={name} />
    </dialog>
  )
}
