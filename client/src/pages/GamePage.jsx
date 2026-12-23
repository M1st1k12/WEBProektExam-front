import { Link, useLocation, useParams } from 'react-router-dom'
import { games } from '../catalog/games'
import { Brand } from '../components/Brand'
import { GameCategory } from '../components/GameCard'
import { TicTacToe } from '../games/tic-tac-toe/TicTacToe'
import '../styles/library.css'

export function GamePage({ authenticated, restoring }) {
  const { slug } = useParams()
  const { pathname, search, state } = useLocation()
  const game = games.find(item => item.slug === slug)
  const from = state?.from
  const back = typeof from === 'string' && /^\/(?:catalog)?(?:\?|$)/.test(from) ? from : '/catalog'

  return (
    <main className="game-detail">
      <header>
        <Brand />
        <Link to={back} className="library-secondary game-detail-back">
          <span aria-hidden="true">←</span> До списку ігор
        </Link>
      </header>
      {game?.slug === 'tic-tac-toe' ? (
        <TicTacToe
          game={game}
          mode={new URLSearchParams(search).get('mode')}
          authenticated={authenticated}
          restoring={restoring}
          routeState={state}
          modesUrl={pathname}
          computerUrl={`${pathname}?mode=computer`}
          friendUrl={`${pathname}?mode=friend`}
        />
      ) : game ? (
        <article className="game-detail-card">
          <img src={'/art/' + game.art + '.webp'} alt="" width="1440" height="810" />
          <div className="game-detail-copy">
            <GameCategory id={game.category} />
            <h1>{game.title}</h1>
            <p>{game.description}</p>
            <p className="game-detail-status">Гра ще недоступна для запуску.</p>
          </div>
        </article>
      ) : <h1>Гру не знайдено</h1>}
    </main>
  )
}
