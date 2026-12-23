import { request } from './auth'
import { authorizedRequest } from '../auth/session'

const pageSize = 30
const messagesPath = (scope, id) => `/${scope === 'room' ? 'rooms' : 'chats'}/${encodeURIComponent(id)}/messages`

export const chatsApi = {
  pageSize,
  history(scope, id, before, signal) {
    const query = new URLSearchParams({ limit: pageSize })
    if (before) query.set('before', before)
    return authorizedRequest(token => request(`${messagesPath(scope, id)}?${query}`, { token, signal }))
  },
  send(scope, id, text) {
    return authorizedRequest(token => request(messagesPath(scope, id), {
      token, method: 'POST', body: { text },
    }))
  },
  invite(friendId, roomId) {
    return authorizedRequest(token => request(`/chats/${encodeURIComponent(friendId)}/invites`, {
      token, method: 'POST', body: { roomId },
    }))
  },
}
