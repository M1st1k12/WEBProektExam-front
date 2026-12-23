import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { GameCategory } from '../components/GameCard'
import { boardGames } from './boardGames'
import { MatchPlayer } from './MatchPlayer'
import { OnlineLobby } from './OnlineLobby'
import { playCell } from './tic-tac-toe/rules'
import './tic-tac-toe/tic-tac-toe.css'

function isPlayerTurn(board) {
  return board.filter(Boolean).length % 2 === 0
}

function ComputerMatch({ gameType, modesLink }) {
  const { Board, rules } = boardGames[gameType]
  const { getComputerMove, getMoveCell, getOutcome, newBoard } = rules
  const [match, setMatch] = useState(() => ({ board: newBoard(), lastMove: null }))
  const { board, lastMove } = match
  const outcome = getOutcome(board)
  const canPlay = !outcome && isPlayerTurn(board)

  useEffect(() => {
    if (getOutcome(board) || isPlayerTurn(board)) return
    const timeout = setTimeout(() => {
      const cell = getMoveCell(board, getComputerMove(board))
      if (cell < 0) return
      setMatch(current => current.board === board ? { board: playCell(board, cell, 'O'), lastMove: cell } : current)
    }, 420)
    return () => clearTimeout(timeout)
  }, [board, getComputerMove, getMoveCell, getOutcome])

  function move(position) {
    setMatch(current => {
      const cell = getMoveCell(current.board, position)
      if (cell < 0 || !isPlayerTurn(current.board) || getOutcome(current.board)) return current
      return { board: playCell(current.board, cell, 'X'), lastMove: cell }
    })
  }

  const status = outcome
    ? ({ X: 'Ти переміг!', O: 'Комп’ютер переміг' }[outcome.winner] || 'Нічия')
    : canPlay ? 'Твій хід' : 'Комп’ютер думає…'

  return (
    <div className="tac-match">
      <div className="tac-match-side">
        <p className="tac-mode-label">Проти комп’ютера</p>
        <p className="tac-state" role="status"><span key={status}>{status}</span></p>
        <div className="tac-players" aria-label="Гравці">
          <MatchPlayer name="Ти" mark="X" active={canPlay} gameType={gameType} />
          <MatchPlayer name="Комп’ютер" mark="O" active={!outcome && !canPlay} gameType={gameType} />
        </div>
      </div>
      <div className="tac-arena">
        <Board board={board} winLine={outcome?.winLine} canPlay={canPlay} lastMove={lastMove} onMove={move} />
      </div>
      <div className="tac-match-actions">
        <button type="button" className="tac-button tac-button--primary" onClick={() => setMatch({ board: newBoard(), lastMove: null })}>
          {outcome ? 'Зіграти ще' : 'Почати заново'}
        </button>
        {modesLink}
      </div>
    </div>
  )
}

export function GameModes({ game, mode, authenticated, restoring, routeState, modesUrl, computerUrl, friendUrl }) {
  return (
    <section className="tac-game" aria-labelledby="tac-title">
      {mode === 'friend' ? (
        <OnlineLobby game={game} authenticated={authenticated} restoring={restoring} modesUrl={modesUrl} routeState={routeState} />
      ) : mode === 'computer' ? (
        <div className="tac-play">
          <h1 id="tac-title">{game.title}</h1>
          <ComputerMatch key={game.roomType} gameType={game.roomType} modesLink={<Link to={modesUrl} state={routeState} className="tac-button">Змінити режим</Link>} />
        </div>
      ) : (
        <div className="tac-lobby">
          <div className="tac-lobby-art">
            <img src={`/art/${game.art}.webp`} alt="" width="1440" height="810" />
          </div>
          <div className="tac-lobby-copy">
            <GameCategory id={game.category} />
            <h1 id="tac-title">{game.title}</h1>
            <p>{game.description}</p>
            <div className="tac-modes" aria-label="Режим гри" role="group">
              <Link to={computerUrl} state={routeState} className="tac-button tac-button--primary">
                Проти комп’ютера <span aria-hidden="true">→</span>
              </Link>
              <Link to={friendUrl} state={routeState} className="tac-button">З другом <span aria-hidden="true">→</span></Link>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
