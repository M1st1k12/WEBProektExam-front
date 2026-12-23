function Mark({ value }) {
  return value && <span className={`tac-mark tac-mark--${value.toLowerCase()}`} aria-hidden="true" />
}

export function TicTacToeBoard({ board, winLine = [], canPlay, onMove, lastMove }) {
  return (
    <div className="tac-board" role="group" aria-label="Ігрове поле три на три">
      {board.map((value, cell) => {
        const available = canPlay && value === null
        return (
          <button
            type="button"
            className="tac-cell"
            key={cell}
            aria-disabled={!available}
            aria-label={`Ряд ${Math.floor(cell / 3) + 1}, клітинка ${cell % 3 + 1}: ${value || 'вільна'}`}
            data-winning={winLine.includes(cell) || undefined}
            data-latest={cell === lastMove || undefined}
            onClick={() => { if (available) onMove(cell) }}
          >
            <Mark value={value} />
          </button>
        )
      })}
    </div>
  )
}
