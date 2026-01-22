import { GameState, Line, Point } from './gameLogic';
import { AIDifficulty } from '../App';

const lineToString = (line: Line): string => {
  const from = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.from : line.to;
  const to = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.to : line.from;
  return `${from.row},${from.col}-${to.row},${to.col}`;
};

export const getAllAvailableLines = (state: GameState): Line[] => {
  const availableLines: Line[] = [];
  const gridSize = state.gridSize;

  for (let row = 0; row <= gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const horizontalLine: Line = {
        from: { row, col },
        to: { row, col: col + 1 }
      };
      if (!state.lines.has(lineToString(horizontalLine))) {
        availableLines.push(horizontalLine);
      }
    }
  }

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col <= gridSize; col++) {
      const verticalLine: Line = {
        from: { row, col },
        to: { row: row + 1, col }
      };
      if (!state.lines.has(lineToString(verticalLine))) {
        availableLines.push(verticalLine);
      }
    }
  }

  return availableLines;
};

const countBoxSides = (state: GameState, box: Point): number => {
  const { row, col } = box;
  let count = 0;

  const topLine = lineToString({ from: { row, col }, to: { row, col: col + 1 } });
  const bottomLine = lineToString({ from: { row: row + 1, col }, to: { row: row + 1, col: col + 1 } });
  const leftLine = lineToString({ from: { row, col }, to: { row: row + 1, col } });
  const rightLine = lineToString({ from: { row, col: col + 1 }, to: { row: row + 1, col: col + 1 } });

  if (state.lines.has(topLine)) count++;
  if (state.lines.has(bottomLine)) count++;
  if (state.lines.has(leftLine)) count++;
  if (state.lines.has(rightLine)) count++;

  return count;
};

const getAdjacentBoxes = (state: GameState, line: Line): Point[] => {
  const boxes: Point[] = [];
  const isHorizontal = line.from.row === line.to.row;

  if (isHorizontal) {
    const row = line.from.row;
    const col = Math.min(line.from.col, line.to.col);
    if (row > 0) boxes.push({ row: row - 1, col });
    if (row < state.gridSize) boxes.push({ row, col });
  } else {
    const col = line.from.col;
    const row = Math.min(line.from.row, line.to.row);
    if (col > 0) boxes.push({ row, col: col - 1 });
    if (col < state.gridSize) boxes.push({ row, col });
  }

  return boxes;
};

const randomChoice = <T>(arr: T[]): T => {
  return arr[Math.floor(Math.random() * arr.length)];
};

const easyAI = (state: GameState): Line | null => {
  const legal = getAllAvailableLines(state);
  if (legal.length === 0) return null;

  const scoringMoves: Line[] = [];
  for (const move of legal) {
    const adjacentBoxes = getAdjacentBoxes(state, move);
    for (const box of adjacentBoxes) {
      if (countBoxSides(state, box) === 3) {
        scoringMoves.push(move);
        break;
      }
    }
  }
  if (scoringMoves.length > 0) {
    return randomChoice(scoringMoves);
  }

  const safeMoves: Line[] = [];
  for (const move of legal) {
    let createsThirdSide = false;
    const adjacentBoxes = getAdjacentBoxes(state, move);
    for (const box of adjacentBoxes) {
      if (countBoxSides(state, box) === 2) {
        createsThirdSide = true;
        break;
      }
    }
    if (!createsThirdSide) {
      safeMoves.push(move);
    }
  }

  if (safeMoves.length > 0) {
    if (Math.random() < 0.2) {
      return randomChoice(legal);
    }
    return randomChoice(safeMoves);
  }

  let bestMoves: Line[] = [];
  let bestPenalty = Infinity;
  for (const move of legal) {
    let penalty = 0;
    const adjacentBoxes = getAdjacentBoxes(state, move);
    for (const box of adjacentBoxes) {
      if (countBoxSides(state, box) === 2) {
        penalty += 1;
      }
    }
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMoves = [move];
    } else if (penalty === bestPenalty) {
      bestMoves.push(move);
    }
  }

  return randomChoice(bestMoves);
};

export const getAIMove = (state: GameState, difficulty: AIDifficulty): Line | null => {
  switch (difficulty) {
    case 'easy':
      return easyAI(state);
    case 'medium':
      return easyAI(state);
    case 'hard':
      return easyAI(state);
    case 'extreme':
      return easyAI(state);
    default:
      return easyAI(state);
  }
};
