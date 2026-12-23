import { request } from './auth'
import { authorizedRequest } from '../auth/session'

export const userProfileUrl = username => `/users/${encodeURIComponent(username)}`

export const usersApi = {
  get: (username, signal) => authorizedRequest(token => request(userProfileUrl(username), { token, signal })),
  updateMe: body => authorizedRequest(token => request('/users/me', { token, method: 'PUT', body })),
}
