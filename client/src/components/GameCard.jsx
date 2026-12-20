import { Link } from 'react-router-dom'
import { getGameCategory } from '../catalog/games'

export function GameCategory({ id }) {
  const category = getGameCategory(id)
  return (
    <span className="game-category" style={{ '--category-color': category.color }}>
      {category.label}
    </span>
  )
}

export function GameCard({ game, from }) {
  return (
    <li className="game-card">
      <Link to={'/games/' + game.slug} state={{ from }}>
        <div className="game-card-art">
          <img src={'/art/' + game.art + '.webp'} alt="" width="1440" height="810" loading="lazy" />
        </div>
        <div className="game-card-info">
          <GameCategory id={game.category} />
          <h3>{game.title}</h3>
          <span className="game-card-arrow" aria-hidden="true">↗</span>
        </div>
      </Link>
    </li>
  )
}
