import { request } from './auth'
import { authorizedRequest } from '../auth/session'

function send(path, options = {}) {
  return authorizedRequest(token => request(path, { ...options, token }))
}

export const friendsApi = {
  list: signal => send('/friends', { signal }),
  requests: signal => send('/friends/requests', { signal }),
  search: (query, signal) => send(`/users/search?query=${encodeURIComponent(query)}`, { signal }),
  invite: userId => send('/friends/requests', { method: 'POST', body: { userId } }),
  accept: id => send(`/friends/requests/${encodeURIComponent(id)}/accept`, { method: 'POST' }),
  decline: id => send(`/friends/requests/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  remove: id => send(`/friends/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}
