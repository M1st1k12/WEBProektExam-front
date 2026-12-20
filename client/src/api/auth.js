const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

export class RequestError extends Error {
  constructor(message, status, fields = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

function fieldErrors(errors) {
  const fields = {}
  for (const [name, messages] of Object.entries(errors ?? {})) {
    const first = Array.isArray(messages)
      ? messages.find(message => typeof message === 'string' && message)
      : messages
    if (typeof first === 'string' && first) fields[name.toLowerCase()] = first
  }
  return fields
}

export async function request(path, { method = 'GET', body, token, signal, session = false } = {}) {
  let response
  try {
    response = await fetch(baseUrl + path, {
      method,
      signal,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(session && { 'X-ProjectG-Session': '1' }),
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new RequestError('Не вдалося з’єднатися із сервером. Спробуйте ще раз.', 0)
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = response.status < 500 && typeof data?.message === 'string'
      ? data.message
      : 'Сервер не зміг виконати запит. Спробуйте ще раз.'
    throw new RequestError(message, response.status, fieldErrors(data?.errors))
  }
  if (!data && response.status !== 204) {
    throw new RequestError('Сервер повернув неочікувану відповідь.', response.status)
  }
  return data
}

export const authApi = {
  login: (body, signal) => request('/auth/login', { method: 'POST', body, signal }),
  register: (body, signal) => request('/auth/register', { method: 'POST', body, signal }),
  refresh: () => request('/auth/refresh', { method: 'POST', session: true }),
  logout: () => request('/auth/logout', { method: 'POST', session: true }),
  profile: (token, signal) => request('/auth/me', { token, signal }),
}
