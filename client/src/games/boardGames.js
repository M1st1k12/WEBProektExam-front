import { TicTacToeBoard } from './tic-tac-toe/Board'
import * as ticTacToe from './tic-tac-toe/rules'
import { ConnectFourBoard } from './connect-four/Board'
import * as connectFour from './connect-four/rules'

export const boardGames = {
  tictactoe: { Board: TicTacToeBoard, rules: ticTacToe, moveField: 'cell' },
  'connect-four': { Board: ConnectFourBoard, rules: connectFour, moveField: 'column' },
}
