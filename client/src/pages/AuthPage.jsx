import { useLayoutEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useMatch, useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
import { friendGameUrl } from '../catalog/games'
import { login } from '../auth/session'
import { AccountPanel } from '../components/AccountPanel'
import { AuthField } from '../components/AuthField'
import { Button } from '../components/Button'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate({ username, email, password, confirmation }, isRegister) {
  const errors = {}
  if (isRegister && !/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
    errors.username = 'Від 3 до 30 символів: латиниця, цифри або підкреслення.'
  }
  if (!emailPattern.test(email)) errors.email = 'Введи коректну електронну пошту.'
  if (!password) errors.password = 'Введи пароль.'
  else if (isRegister && (password.length < 8 || password.length > 100 ||
    !/[A-Za-z]/.test(password) || !/\p{Decimal_Number}/u.test(password))) {
    errors.password = 'Від 8 до 100 символів, щонайменше одна латинська літера й одна цифра.'
  }
  if (isRegister && !confirmation) errors.confirmation = 'Повтори пароль.'
  else if (isRegister && confirmation !== password) errors.confirmation = 'Паролі не збігаються.'
  return errors
}

export function AuthPage({ authenticated }) {
  const isRegister = Boolean(useMatch('/register'))
  const { state } = useLocation()
  const resumeFriendGame = state?.resumeFriendGame === true ? 'tic-tac-toe' : state?.resumeFriendGame
  if (authenticated) return <Navigate to={friendGameUrl(resumeFriendGame) || '/profile'} replace />

  return (
    <AccountPanel title={isRegister ? 'Створи акаунт' : 'З поверненням'} titleId="form-title"
      registering={isRegister} resumeFriendGame={resumeFriendGame}>
      <AuthForm key={isRegister ? 'register' : 'login'} isRegister={isRegister} />
    </AccountPanel>
  )
}

function AuthForm({ isRegister }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const activeRequest = useRef(null)
  const formRef = useRef(null)
  const nextFocus = useRef(null)

  useLayoutEffect(() => () => activeRequest.current?.abort(), [])
  useLayoutEffect(() => {
    if (!nextFocus.current) return
    formRef.current?.elements.namedItem(nextFocus.current)?.focus()
    nextFocus.current = null
  }, [errors])

  function clearField(event) {
    const name = event.target.name
    setErrors(current => ({ ...current, [name]: undefined }))
    setMessage('')
  }

  async function submit(event) {
    event.preventDefault()
    if (activeRequest.current) return
    const form = event.currentTarget
    const data = new FormData(form)
    const fields = {
      username: (data.get('username') ?? '').trim(),
      email: (data.get('email') ?? '').trim(),
      password: data.get('password') ?? '',
      confirmation: data.get('confirmation') ?? '',
    }
    const invalid = validate(fields, isRegister)

    nextFocus.current = Object.keys(invalid)[0]
    setErrors(invalid)
    setMessage('')
    if (nextFocus.current) return

    const controller = new AbortController()
    activeRequest.current = controller
    setPending(true)
    try {
      const { username, email, password } = fields
      if (isRegister) {
        await authApi.register({ username, email, password }, controller.signal)
        if (!controller.signal.aborted) {
          navigate('/login', { replace: true, state: { registered: true, resumeFriendGame: location.state?.resumeFriendGame } })
        }
      } else {
        await login({ email, password }, controller.signal)
      }
    } catch (error) {
      if (controller.signal.aborted) return
      const fieldErrors = error.fields ?? {}
      nextFocus.current = Object.keys(fieldErrors).find(name => form.elements.namedItem(name))
      setErrors(fieldErrors)
      setMessage(error.message || 'Не вдалося виконати запит.')
    } finally {
      activeRequest.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <>
      {!isRegister && location.state?.registered && (
        <p className="auth-feedback auth-success" role="status">Акаунт створено. Тепер увійди.</p>
      )}
      <form ref={formRef} noValidate onSubmit={submit} aria-busy={pending}>
        <fieldset disabled={pending}>
          {isRegister && (
            <div className="auth-extra">
              <AuthField name="username" label="Нікнейм" autoComplete="username" error={errors.username} onChange={clearField}
                hint="3–30 знаків: латиниця, цифри, _." />
            </div>
          )}
          <AuthField name="email" label="Електронна пошта" type="email"
            autoComplete={isRegister ? 'email' : 'username'} error={errors.email} onChange={clearField} />
          <AuthField name="password" label="Пароль" type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'} error={errors.password} onChange={clearField}
            hint={isRegister ? "8–100 символів, латинська літера й цифра." : undefined} />
          {isRegister && (
            <div className="auth-extra">
              <AuthField name="confirmation" label="Повтори пароль" type="password"
                autoComplete="new-password" error={errors.confirmation} onChange={clearField} />
            </div>
          )}
          {message && <p className="auth-feedback auth-error" role="alert">{message}</p>}
          <Button className="auth-submit" type="submit">
            {isRegister ? (pending ? 'Створюємо акаунт…' : 'Зареєструватися') : (pending ? 'Входимо…' : 'Увійти')}
            <span aria-hidden="true">→</span>
          </Button>
        </fieldset>
      </form>
    </>
  )
}
