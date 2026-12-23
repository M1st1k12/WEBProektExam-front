import { Link } from 'react-router-dom'
import { roomUrl } from '../api/rooms'
import { useJoinRoom } from '../games/useJoinRoom'

export function GameInvite({ message }) {
  const roomId = message.invite?.roomId
  const { join, joining, expired, error } = useJoinRoom(message.mine ? null : roomId, message.expiresAt)

  return (
    <div className="friend-chat-invite">
      <p>Запрошення до гри</p>
      <strong>{message.invite?.gameName || 'Хрестики-нулики'}</strong>
      {roomId && (message.mine ? (
        <Link to={roomUrl(roomId)} className="social-button social-button--subtle">Відкрити кімнату</Link>
      ) : (
        <button type="button" className="social-button social-button--primary" disabled={joining || expired} onClick={join}>
          {expired ? 'Термін минув' : joining ? 'Приєднуємося…' : 'Приєднатися'}
        </button>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
