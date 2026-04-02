export interface Point {
  row: number;
  col: number;
}

export interface Line {
  from: Point;
  to: Point;
}

export interface GameState {
  gridSize: number;
  currentPlayer: number;
  boxes: number[][];
  lines: Map<string, number>;
  player1Score: number;
  player2Score: number;
  gameOver: boolean;
  winner: number;
}

export const initializeGame = (gridSize: number): GameState => {
  const boxes: number[][] = [];
  for (let i = 0; i < gridSize; i++) {
    boxes.push(new Array(gridSize).fill(0));
  }

  return {
    gridSize,
    currentPlayer: 1,
    boxes,
    lines: new Map(),
    player1Score: 0,
    player2Score: 0,
    gameOver: false,
    winner: 0,
  };
};

const lineToString = (line: Line): string => {
  const from = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.from : line.to;
  const to = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.to : line.from;
  return `${from.row},${from.col}-${to.row},${to.col}`;
};

const getBoxesCompletedByLine = (state: GameState, line: Line): Point[] => {
  const completedBoxes: Point[] = [];
  const newLines = new Map(state.lines);
  newLines.set(lineToString(line), state.currentPlayer);

  const isHorizontal = line.from.row === line.to.row;

  if (isHorizontal) {
    const row = line.from.row;
    const col = Math.min(line.from.col, line.to.col);

    if (row > 0) {
      const box = { row: row - 1, col };
      if (isBoxComplete(state.gridSize, newLines, box)) {
        completedBoxes.push(box);
      }
    }

    if (row < state.gridSize) {
      const box = { row, col };
      if (isBoxComplete(state.gridSize, newLines, box)) {
        completedBoxes.push(box);
      }
    }
  } else {
    const col = line.from.col;
    const row = Math.min(line.from.row, line.to.row);

    if (col > 0) {
      const box = { row, col: col - 1 };
      if (isBoxComplete(state.gridSize, newLines, box)) {
        completedBoxes.push(box);
      }
    }

    if (col < state.gridSize) {
      const box = { row, col };
      if (isBoxComplete(state.gridSize, newLines, box)) {
        completedBoxes.push(box);
      }
    }
  }

  return completedBoxes;
};

const isBoxComplete = (_gridSize: number, lines: Map<string, number>, box: Point): boolean => {
  const { row, col } = box;

  const topLine = lineToString({ from: { row, col }, to: { row, col: col + 1 } });
  const bottomLine = lineToString({ from: { row: row + 1, col }, to: { row: row + 1, col: col + 1 } });
  const leftLine = lineToString({ from: { row, col }, to: { row: row + 1, col } });
  const rightLine = lineToString({ from: { row, col: col + 1 }, to: { row: row + 1, col: col + 1 } });

  return lines.has(topLine) && lines.has(bottomLine) && lines.has(leftLine) && lines.has(rightLine);
};

const checkGameOver = (state: GameState): boolean => {
  const totalBoxes = state.gridSize * state.gridSize;
  return state.player1Score + state.player2Score === totalBoxes;
};

const getWinner = (state: GameState): number => {
  if (state.player1Score > state.player2Score) return 1;
  if (state.player2Score > state.player1Score) return 2;
  return 0;
};

export const makeMove = (state: GameState, line: Line): GameState => {
  const lineStr = lineToString(line);

  if (state.lines.has(lineStr) || state.gameOver) {
    return state;
  }

  const newLines = new Map(state.lines);
  newLines.set(lineStr, state.currentPlayer);

  const completedBoxes = getBoxesCompletedByLine(state, line);

  const newBoxes = state.boxes.map(row => [...row]);
  completedBoxes.forEach(box => {
    newBoxes[box.row][box.col] = state.currentPlayer;
  });

  let newPlayer1Score = state.player1Score;
  let newPlayer2Score = state.player2Score;

  if (state.currentPlayer === 1) {
    newPlayer1Score += completedBoxes.length;
  } else {
    newPlayer2Score += completedBoxes.length;
  }

  const nextPlayer = completedBoxes.length > 0 ? state.currentPlayer : (state.currentPlayer === 1 ? 2 : 1);

  const newState: GameState = {
    ...state,
    lines: newLines,
    boxes: newBoxes,
    currentPlayer: nextPlayer,
    player1Score: newPlayer1Score,
    player2Score: newPlayer2Score,
  };

  const gameOver = checkGameOver(newState);

  return {
    ...newState,
    gameOver,
    winner: gameOver ? getWinner(newState) : 0,
  };
};
