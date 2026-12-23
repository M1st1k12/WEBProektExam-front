import { request } from './auth'
import { authorizedRequest } from '../auth/session'

function roomPath(id) {
  return `/rooms/${encodeURIComponent(id)}`
}

function send(path, options = {}) {
  return authorizedRequest(token => request(path, { ...options, token }))
}

export const roomsApi = {
  active: signal => send('/rooms/active', { signal }),
  create: gameType => send('/rooms', { method: 'POST', body: { gameType } }),
  get: (id, signal) => send(roomPath(id), { signal }),
  join: id => send(`${roomPath(id)}/join`, { method: 'POST' }),
  move: (id, move) => send(`${roomPath(id)}/moves`, { method: 'POST', body: move }),
  leave: id => send(`${roomPath(id)}/leave`, { method: 'POST' }),
}

export const roomUrl = roomPath
