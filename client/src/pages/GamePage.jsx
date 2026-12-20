import { Link, useLocation, useParams } from 'react-router-dom'
import { games } from '../catalog/games'
import { Brand } from '../components/Brand'
import { GameCategory } from '../components/GameCard'
import '../styles/library.css'

export function GamePage() {
  const { slug } = useParams()
  const { state } = useLocation()
  const game = games.find(item => item.slug === slug)
  const from = state?.from
  const back = typeof from === 'string' && /^\/(?:catalog)?(?:\?|$)/.test(from) ? from : '/catalog'

  return (
    <main className="game-detail">
      <header><Brand /><Link to={back}>← До списку ігор</Link></header>
      {game ? (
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
