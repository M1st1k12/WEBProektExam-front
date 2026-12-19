import { authApi, RequestError } from '../api/auth'

// The backend returns both tokens in JSON, so the session stays in memory.
let session = null
let refreshTimer
let pendingRefresh
const listeners = new Set()

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function isAuthenticated() {
  return session !== null
}

function scheduleRefresh(delay) {
  clearTimeout(refreshTimer)
  const current = session
  refreshTimer = setTimeout(() => {
    refreshSession().catch(() => {
      if (session === current) scheduleRefresh(10_000)
    })
  }, delay)
}

function setSession(next) {
  const wasAuthenticated = isAuthenticated()
  session = next
  clearTimeout(refreshTimer)

  if (next && Number.isFinite(next.expiresAt)) {
    const delay = Math.min(next.expiresAt - Date.now(), 2_147_483_647)
    scheduleRefresh(Math.max(1000, delay))
  }
  if (wasAuthenticated !== isAuthenticated()) {
    for (const listener of listeners) listener()
  }
}

function readSession(data) {
  if (typeof data?.accessToken !== 'string' || !data.accessToken ||
      typeof data.refreshToken !== 'string' || !data.refreshToken) {
    throw new RequestError('Сервер не повернув дані сесії.', 0)
  }
  return {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    expiresAt: Date.parse(data.accessTokenExpiresAt),
  }
}

function refreshSession() {
  if (pendingRefresh) return pendingRefresh
  const current = session
  if (!current) return Promise.resolve(null)

  // Timed refresh and a 401 can arrive together. Rotate the token only once.
  const refresh = authApi.refresh(current.refreshToken)
    .then(data => {
      if (session === current) setSession(readSession(data))
      return session
    })
    .catch(error => {
      if (session !== current) return session
      if (error.status !== 401 && error.status !== 403) throw error
      setSession(null)
      return null
    })
    .finally(() => {
      if (pendingRefresh === refresh) pendingRefresh = undefined
    })

  pendingRefresh = refresh
  return refresh
}

export async function login(credentials, signal) {
  const next = readSession(await authApi.login(credentials, signal))
  signal?.throwIfAborted()
  pendingRefresh = undefined
  setSession(next)
}

export async function loadProfile(signal) {
  return authorizedRequest(token => authApi.profile(token, signal))
}

export async function authorizedRequest(send) {
  const current = session
  if (!current) throw new RequestError('Увійдіть до свого акаунта.', 401)

  try {
    return await send(current.accessToken)
  } catch (error) {
    if (error.status !== 401) throw error
  }

  const active = session === current ? await refreshSession() : session
  if (!active) throw new RequestError('Сесія завершилася. Увійдіть ще раз.', 401)
  return send(active.accessToken)
}
