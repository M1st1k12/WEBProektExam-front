export const columns = 7
export const rows = 6
const directions = [[0, 1], [1, 0], [1, 1], [1, -1]]
const preferredColumns = [3, 2, 4, 1, 5, 0, 6]

export function newBoard() {
  return Array(rows * columns).fill(null)
}

export function getMoveCell(board, column) {
  if (!Number.isInteger(column) || column < 0 || column >= columns) return -1
  for (let row = rows - 1; row >= 0; row--) {
    const index = row * columns + column
    if (board[index] === null) return index
  }
  return -1
}

export function getOutcome(board) {
  for (let index = 0; index < board.length; index++) {
    const mark = board[index]
    if (!mark) continue
    const row = Math.floor(index / columns)
    const column = index % columns

    for (const [dy, dx] of directions) {
      const endRow = row + dy * 3
      const endColumn = column + dx * 3
      if (endRow >= rows || endColumn < 0 || endColumn >= columns) continue

      const step = dy * columns + dx
      const line = [index, index + step, index + step * 2, index + step * 3]
      if (line.every(cell => board[cell] === mark)) return { winner: mark, winLine: line }
    }
  }
  return board.every(Boolean) ? { winner: null, winLine: [] } : null
}

function withMove(board, column, mark) {
  const next = [...board]
  next[getMoveCell(board, column)] = mark
  return next
}

function winningColumn(board, available, mark) {
  return available.find(column => getOutcome(withMove(board, column, mark))?.winner === mark)
}

export function getComputerMove(board) {
  const available = preferredColumns.filter(column => getMoveCell(board, column) >= 0)
  const win = winningColumn(board, available, 'O')
  if (win !== undefined) return win

  const safe = available.find(column => {
    const next = withMove(board, column, 'O')
    const replies = available.filter(reply => getMoveCell(next, reply) >= 0)
    return winningColumn(next, replies, 'X') === undefined
  })
  return safe ?? winningColumn(board, available, 'X') ?? available[0]
}
