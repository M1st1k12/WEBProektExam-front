import { request } from './auth'
import { authorizedRequest } from '../auth/session'

function roomPath(id) {
  return `/rooms/${encodeURIComponent(id)}`
}

function send(path, options = {}) {
  return authorizedRequest(token => request(path, { ...options, token }))
}

export const ticTacToeUrl = '/games/tic-tac-toe'
export const friendGameUrl = `${ticTacToeUrl}?mode=friend`
export const roomsApi = {
  active: signal => send('/rooms/active', { signal }),
  create: () => send('/rooms', { method: 'POST' }),
  get: (id, signal) => send(roomPath(id), { signal }),
  join: id => send(`${roomPath(id)}/join`, { method: 'POST' }),
  move: (id, cell) => send(`${roomPath(id)}/moves`, { method: 'POST', body: { cell } }),
  leave: id => send(`${roomPath(id)}/leave`, { method: 'POST' }),
}

export const roomUrl = roomPath
