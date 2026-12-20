import { request } from './auth'
import { authorizedRequest } from '../auth/session'

function send(path, options = {}) {
  return authorizedRequest(token => request(path, { ...options, token }))
}

export const friendsApi = {
  list: signal => send('/friends', { signal }),
  async requests(signal) {
    const [incoming, outgoing] = await Promise.all([
      send('/friends/requests/incoming', { signal }),
      send('/friends/requests/outgoing', { signal }),
    ])
    return { incoming, outgoing }
  },
  search: (query, signal) => send(`/users/search?query=${encodeURIComponent(query)}`, { signal }),
  invite: username => send('/friends/requests', { method: 'POST', body: { username } }),
  accept: id => send(`/friends/requests/${encodeURIComponent(id)}/accept`, { method: 'POST' }),
  decline: id => send(`/friends/requests/${encodeURIComponent(id)}/decline`, { method: 'POST' }),
  cancel: id => send(`/friends/requests/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  remove: id => send(`/friends/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}
