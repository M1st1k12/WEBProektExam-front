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

export function AccountPanel({ title, titleId, registering, resumeFriendGame, children }) {
  const tabState = resumeFriendGame ? { resumeFriendGame: true } : undefined
  return (
    <main className="auth-screen">
      <header className="auth-header"><Brand /></header>
      <section className="auth-form-panel" aria-labelledby={titleId}>
        <nav className="auth-tabs" data-mode={registering ? 'register' : 'login'} aria-label="Доступ до акаунта">
          <NavLink to="/login" state={tabState}>Вхід</NavLink>
          <NavLink to="/register" state={tabState}>Реєстрація</NavLink>
        </nav>
        <div className="auth-form-content">
          <div className="auth-intro" key={title}>
            <h1 id={titleId}>{title}</h1>
            <p className="auth-description">
              {registering ? 'Друзі знайдуть тебе за ніком.' : 'Увійди, щоб грати з друзями.'}
            </p>
          </div>
          {children}
        </div>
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
