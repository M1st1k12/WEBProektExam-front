import '../styles/social.css'
import { NavLink } from 'react-router-dom'

import { Brand } from './Brand'

export function ClubLayout({ children }) {
  return <div className="club-layout">
    <aside className="club-rail">
      <Brand />
      <nav aria-label="Меню гравця">
        <NavLink to="/profile">Мій профіль</NavLink>
        <NavLink to="/friends">Друзі</NavLink>
      </nav>
    </aside>
    <main className="club-content">{children}</main>
  </div>
}
