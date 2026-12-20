import { NavLink } from 'react-router-dom'
import { Brand } from './Brand'
import '../styles/auth.css'

export function SessionLoading() {
  return (
    <main className="session-loading">
      <div className="session-loading-content">
        <Brand linked={false} />
        <div className="session-loading-track" aria-hidden="true" />
        <p role="status">Відновлюємо сесію…</p>
      </div>
    </main>
  )
}

export function AccountPanel({ title, titleId, registering, children }) {
  return (
    <main className="auth-screen">
      <header className="auth-header"><Brand /></header>
      <section className="auth-form-panel" aria-labelledby={titleId}>
        <nav className="auth-tabs" data-mode={registering ? 'register' : 'login'} aria-label="Доступ до акаунта">
          <NavLink to="/login">Вхід</NavLink>
          <NavLink to="/register">Реєстрація</NavLink>
        </nav>
        <div className="auth-form-content">
          <h1 id={titleId}>{title}</h1>
          <p className="auth-description">
            {registering ? 'Друзі зможуть знайти тебе за нікнеймом.' : 'Увійди до свого акаунта ProjectG.'}
          </p>
          {children}
        </div>
        {!registering && (
          <div className="auth-friends-note">
            <strong>Збери свою команду</strong>
            <p>Після входу знайди друзів за нікнеймом і надішли заявку.</p>
          </div>
        )}
      </section>
      <aside className="auth-visual">
        <div className="auth-artwork" aria-hidden="true" />
        <div className="auth-visual-copy">
          <p>Твій хід<span>.</span></p>
          <span>Браузерні ігри для компанії.</span>
        </div>
      </aside>
    </main>
  )
}
