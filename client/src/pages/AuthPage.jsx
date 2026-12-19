import { useLayoutEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useMatch, useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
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
  if (!emailPattern.test(email)) errors.email = 'Введіть коректну електронну пошту.'
  if (!password) errors.password = 'Введіть пароль.'
  else if (isRegister && (password.length < 8 || password.length > 100 ||
    !/[A-Za-z]/.test(password) || !/\p{Decimal_Number}/u.test(password))) {
    errors.password = 'Від 8 до 100 символів, щонайменше одна латинська літера й одна цифра.'
  }
  if (isRegister && !confirmation) errors.confirmation = 'Повторіть пароль.'
  else if (isRegister && confirmation !== password) errors.confirmation = 'Паролі не збігаються.'
  return errors
}

export function AuthPage({ authenticated }) {
  const isRegister = Boolean(useMatch('/register'))
  if (authenticated) return <Navigate to="/profile" replace />

  return (
    <AccountPanel title={isRegister ? 'Створи акаунт' : 'З поверненням'} titleId="form-title" registering={isRegister}>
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

  useLayoutEffect(() => () => activeRequest.current?.abort(), [])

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

    setErrors(invalid)
    setMessage('')
    const firstInvalid = Object.keys(invalid)[0]
    if (firstInvalid) {
      form.elements.namedItem(firstInvalid)?.focus()
      return
    }

    const controller = new AbortController()
    activeRequest.current = controller
    setPending(true)
    try {
      const { username, email, password } = fields
      if (isRegister) {
        await authApi.register({ username, email, password }, controller.signal)
        if (!controller.signal.aborted) {
          navigate('/login', { replace: true, state: { registered: true } })
        }
      } else {
        await login({ email, password }, controller.signal)
      }
    } catch (error) {
      if (controller.signal.aborted) return
      setErrors(error.fields ?? {})
      setMessage(error.message || 'Не вдалося виконати запит.')
    } finally {
      activeRequest.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <>
      {!isRegister && location.state?.registered && (
        <p className="auth-feedback auth-success" role="status">Акаунт створено. Тепер увійдіть.</p>
      )}
      <form noValidate onSubmit={submit} aria-busy={pending}>
        <fieldset disabled={pending}>
          {isRegister && (
            <div className="auth-extra">
              <AuthField name="username" label="Нікнейм" autoComplete="username" error={errors.username} onChange={clearField}
                hint="3–30 символів: латиниця, цифри або підкреслення." />
            </div>
          )}
          <AuthField name="email" label="Електронна пошта" type="email"
            autoComplete={isRegister ? 'email' : 'username'} error={errors.email} onChange={clearField} />
          <AuthField name="password" label="Пароль" type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'} error={errors.password} onChange={clearField}
            hint={isRegister ? "8–100 символів, латинська літера й цифра." : undefined} />
          {isRegister && (
            <div className="auth-extra">
              <AuthField name="confirmation" label="Повторіть пароль" type="password"
                autoComplete="new-password" error={errors.confirmation} onChange={clearField} />
            </div>
          )}
          {message && <p className="auth-feedback auth-error" role="alert">{message}</p>}
          <Button className="auth-submit" type="submit">{pending ? 'Зачекайте…' : isRegister ? 'Зареєструватися' : 'Увійти'} <span aria-hidden="true">→</span></Button>
        </fieldset>
      </form>
    </>
  )
}
