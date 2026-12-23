import { columns, getMoveCell, rows } from './rules'
import './connect-four.css'

export function ConnectFourBoard({ board, winLine = [], canPlay, onMove, lastMove }) {
  return (
    <div className="four-board" role="group" aria-label="Поле шість на сім. Обери колонку, щоб опустити фішку.">
      {Array.from({ length: columns }, (_, column) => {
        const landingCell = getMoveCell(board, column)
        const available = canPlay && landingCell >= 0
        const pieces = Array.from({ length: rows }, (_, row) => board[row * columns + column])
        const description = pieces.map(piece => piece === 'X' ? 'лаймова' : piece === 'O' ? 'фіолетова' : 'вільна').join(', ')

        return (
          <button
            type="button"
            className="four-column"
            key={column}
            aria-disabled={!available}
            aria-label={`Колонка ${column + 1}, згори вниз: ${description}`}
            onClick={() => { if (available) onMove(column) }}
          >
            <span className="four-column-number" aria-hidden="true">{column + 1}</span>
            {pieces.map((mark, row) => {
              const cell = row * columns + column
              return (
                <span className="four-slot" key={row} data-winning={winLine.includes(cell) || undefined} aria-hidden="true">
                  {mark && (
                    <span
                      className={`four-disc four-disc--${mark.toLowerCase()}`}
                      data-latest={cell === lastMove || undefined}
                      style={cell === lastMove ? { '--drop-distance': `${(row + 1) * -113}%` } : undefined}
                    />
                  )}
                </span>
              )
            })}
          </button>
        )
      })}
    </div>
  )
}
