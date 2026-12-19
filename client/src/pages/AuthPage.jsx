import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
import { login } from '../auth/session'
import { AuthField } from '../components/AuthField'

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

export function AuthPage({ mode, authenticated }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const isRegister = mode === 'register'
  if (authenticated) return <Navigate to="/profile" replace />

  function clearField(event) {
    const name = event.target.name
    setErrors(current => ({ ...current, [name]: undefined }))
    setMessage('')
  }

  async function submit(event) {
    event.preventDefault()
    if (pending) return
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

    setPending(true)
    try {
      const { username, email, password } = fields
      if (isRegister) {
        await authApi.register({ username, email, password })
        navigate('/login', { replace: true, state: { registered: true } })
      } else {
        await login({ email, password })
      }
    } catch (error) {
      setErrors(error.fields ?? {})
      setMessage(error.message || 'Не вдалося виконати запит.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="brand">ProjectG</Link>
      <section className="panel" aria-labelledby="form-title">
        <h1 id="form-title">{isRegister ? 'Створіть акаунт' : 'Вхід'}</h1>
        {!isRegister && location.state?.registered && (
          <p className="notice" role="status">Акаунт створено. Тепер увійдіть.</p>
        )}
        <form noValidate onSubmit={submit} aria-busy={pending}>
          <fieldset disabled={pending}>
            {isRegister && <AuthField name="username" label="Нікнейм" autoComplete="username" error={errors.username} onChange={clearField} />}
            <AuthField name="email" label="Електронна пошта" type="email"
              autoComplete={isRegister ? 'email' : 'username'} error={errors.email} onChange={clearField} />
            <AuthField name="password" label="Пароль" type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'} error={errors.password} onChange={clearField} />
            {isRegister && <AuthField name="confirmation" label="Повторіть пароль" type="password"
              autoComplete="new-password" error={errors.confirmation} onChange={clearField} />}
            {message && <p className="error" role="alert">{message}</p>}
            <button type="submit">{pending ? 'Зачекайте…' : isRegister ? 'Зареєструватися' : 'Увійти'}</button>
          </fieldset>
        </form>
        <p className="switch">
          {isRegister ? 'Вже є акаунт?' : 'Ще немає акаунта?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Увійти' : 'Зареєструватися'}</Link>
        </p>
      </section>
    </main>
  )
}
