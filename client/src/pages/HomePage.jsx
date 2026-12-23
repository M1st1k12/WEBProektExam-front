import { useSyncExternalStore } from 'react'
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { isAuthenticated, subscribe } from '../auth/session'
import { categories, games } from '../catalog/games'
import { Brand } from '../components/Brand'
import { GameCard } from '../components/GameCard'
import { LibraryAccountLink } from '../components/LibraryAccountLink'
import '../styles/library.css'

export function HomePage() {
  return <GameLibrary featured />
}

export function GameLibrary({ featured = false }) {
  const location = useLocation()
  const authenticated = useSyncExternalStore(subscribe, isAuthenticated)
  const [params, setParams] = useSearchParams()
  const category = categories.find(item => item.id === params.get('category'))?.id ?? 'all'
  const query = params.get('q') ?? ''
  const search = query.trim().toLocaleLowerCase('uk')
  const visibleGames = games.filter(game => (
    (category === 'all' || game.category === category) &&
    game.title.toLocaleLowerCase('uk').includes(search)
  ))

  function setFilter(key, value, replace = false) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace, preventScrollReset: true })
  }

  function selectCategory(id, scroll = false) {
    setFilter('category', id === 'all' ? '' : id)
    if (scroll) document.getElementById('game-list')?.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="library-shell">
      <aside className="library-rail">
        <Brand />
        <nav className="library-navigation" aria-label="Головне меню">
          <NavLink to="/" end><span aria-hidden="true">⌂</span> Головна</NavLink>
          <NavLink to="/catalog"><span aria-hidden="true">▦</span> Каталог</NavLink>
          <NavLink to="/friends"><span aria-hidden="true">♧</span> Друзі</NavLink>
        </nav>
        <div className="library-rail-categories">
          <h2>Жанри</h2>
          {categories.slice(1).map(item => (
            <button type="button" key={item.id} aria-pressed={category === item.id}
              onClick={() => selectCategory(item.id, true)}>
              <span aria-hidden="true" style={{ color: item.color }}>{item.icon}</span>{item.label}
            </button>
          ))}
        </div>
      </aside>

      <div className="library-content">
        <header className="library-topbar">
          <Brand />
          <form className="library-search" role="search" onSubmit={event => {
            event.preventDefault()
            document.getElementById('game-list')?.scrollIntoView({ block: 'start' })
          }}>
            <span aria-hidden="true">⌕</span>
            <input type="search" aria-label="Пошук ігор" placeholder="Знайти гру…" value={query}
              onChange={event => setFilter('q', event.target.value, true)} />
          </form>
          {authenticated ? <LibraryAccountLink /> : <Link className="library-cta" to="/login">Увійти</Link>}
        </header>

        <main className="library-main">
          {featured && (
            <section className="library-hero" aria-labelledby="library-title">
              <div className="library-hero-copy">
                <h1 id="library-title">У гру.<br /><span>Разом.</span></h1>
                <p>Від настільних дуелей до нічних перегонів. Знайди гру для своєї компанії.</p>
                <div className="library-hero-actions">
                  <a className="library-cta" href="#game-list">Знайти гру <span aria-hidden="true">↗</span></a>
                  <Link className="library-secondary" to="/friends">Друзі</Link>
                </div>
              </div>
              <Link className="library-hero-game" to="/games/chess" state={{ from: location.pathname + location.search }}>
                <span>Настільні</span> Шахи <span aria-hidden="true">↗</span>
              </Link>
            </section>
          )}

          <section className="library-games" id="game-list" aria-labelledby="games-title">
            <div className="library-section-header">
              {featured ? <h2 id="games-title">Обирай свою гру</h2> : <h1 id="games-title">Каталог ігор</h1>}
              {featured && <Link to="/catalog">Увесь каталог <span aria-hidden="true">→</span></Link>}
            </div>
            <div className="library-filters" role="group" aria-label="Категорії ігор">
              {categories.map(item => (
                <button type="button" key={item.id} aria-pressed={category === item.id}
                  onClick={() => selectCategory(item.id)}>
                  <span aria-hidden="true" style={{ color: item.color }}>{item.icon}</span>{item.label}
                </button>
              ))}
            </div>
            <p className="library-sr-only" role="status">Знайдено ігор: {visibleGames.length}</p>
            {visibleGames.length ? (
              <ul className="library-game-grid" key={category}>
                {visibleGames.map(game => <GameCard key={game.slug} game={game} from={location.pathname + location.search} />)}
              </ul>
            ) : (
              <div className="library-empty">
                <p>За цими умовами ігор не знайдено.</p>
                <button className="library-secondary" type="button" onClick={() => setParams({})}>Скинути фільтри</button>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
