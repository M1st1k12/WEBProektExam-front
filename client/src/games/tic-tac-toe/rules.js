const winningLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

const computerPreference = [4, 0, 2, 6, 8, 1, 3, 5, 7]

export function newBoard() {
  return Array(9).fill(null)
}

export function getOutcome(board) {
  const winLine = winningLines.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c])
  if (winLine) return { winner: board[winLine[0]], winLine }
  if (board.every(Boolean)) return { winner: null, winLine: [] }
  return null
}

export function playCell(board, cell, mark) {
  return board.map((value, index) => index === cell ? mark : value)
}

export function getMoveCell(board, cell) {
  return board[cell] === null ? cell : -1
}

export function getComputerMove(board) {
  const empty = computerPreference.filter(cell => board[cell] === null)
  for (const mark of ['O', 'X']) {
    const decisive = empty.find(cell => getOutcome(playCell(board, cell, mark))?.winner === mark)
    if (decisive !== undefined) return decisive
  }
  return empty[0]
}
