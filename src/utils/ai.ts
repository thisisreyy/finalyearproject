import { GameState, Line, Point, makeMove } from './gameLogic';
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

const getBoxesCompletedByMove = (state: GameState, move: Line): number => {
  const adjacentBoxes = getAdjacentBoxes(state, move);
  let count = 0;
  for (const box of adjacentBoxes) {
    if (countBoxSides(state, box) === 3) {
      count++;
    }
  }
  return count;
};

const createsThirdSide = (state: GameState, move: Line): boolean => {
  const adjacentBoxes = getAdjacentBoxes(state, move);
  for (const box of adjacentBoxes) {
    if (countBoxSides(state, box) === 2) {
      return true;
    }
  }
  return false;
};

const countThirdSidesAfter = (state: GameState, move: Line): number => {
  const adjacentBoxes = getAdjacentBoxes(state, move);
  let count = 0;
  for (const box of adjacentBoxes) {
    if (countBoxSides(state, box) === 2) {
      count++;
    }
  }
  return count;
};

const getScoringMovesInState = (state: GameState): Line[] => {
  const legal = getAllAvailableLines(state);
  const scoring: Line[] = [];
  for (const move of legal) {
    if (getBoxesCompletedByMove(state, move) > 0) {
      scoring.push(move);
    }
  }
  return scoring;
};

const simulateGreedyCapture = (state: GameState): number => {
  let currentState = state;
  let totalCaptured = 0;

  let iterations = 0;
  const maxIterations = 100;

  while (iterations < maxIterations) {
    const scoringMoves = getScoringMovesInState(currentState);
    if (scoringMoves.length === 0) break;

    const move = scoringMoves[0];
    const boxesCaptured = getBoxesCompletedByMove(currentState, move);
    totalCaptured += boxesCaptured;
    currentState = makeMove(currentState, move);
    iterations++;
  }

  return totalCaptured;
};

const safeHeuristic = (state: GameState, move: Line): number => {
  const adjacentBoxes = getAdjacentBoxes(state, move);
  let score = 0;

  if (adjacentBoxes.length === 0) {
    score += 3;
  } else if (adjacentBoxes.length === 1) {
    score += 1;
  }

  for (const box of adjacentBoxes) {
    const sides = countBoxSides(state, box);
    if (sides === 1) {
      score -= 2;
    } else if (sides === 0) {
      score += 1;
    }
  }

  return score;
};

const mediumAI = (state: GameState): Line | null => {
  const legal = getAllAvailableLines(state);
  if (legal.length === 0) return null;

  const scoringMoves: { move: Line; boxes: number; futureScoring: number }[] = [];
  for (const move of legal) {
    const boxesCompleted = getBoxesCompletedByMove(state, move);
    if (boxesCompleted > 0) {
      const nextState = makeMove(state, move);
      const futureScoringMoves = getScoringMovesInState(nextState);
      const futureScoring = futureScoringMoves.length;
      scoringMoves.push({ move, boxes: boxesCompleted, futureScoring });
    }
  }

  if (scoringMoves.length > 0) {
    scoringMoves.sort((a, b) => {
      if (b.boxes !== a.boxes) return b.boxes - a.boxes;
      return b.futureScoring - a.futureScoring;
    });
    return scoringMoves[0].move;
  }

  const safeMoves: { move: Line; score: number }[] = [];
  for (const move of legal) {
    if (!createsThirdSide(state, move)) {
      const score = safeHeuristic(state, move);
      safeMoves.push({ move, score });
    }
  }

  if (safeMoves.length > 0) {
    safeMoves.sort((a, b) => b.score - a.score);
    const bestScore = safeMoves[0].score;
    const tiedMoves = safeMoves.filter(m => m.score === bestScore);
    if (tiedMoves.length > 1 && Math.random() < 0.1) {
      return tiedMoves[Math.floor(Math.random() * tiedMoves.length)].move;
    }
    return safeMoves[0].move;
  }

  let bestMoves: Line[] = [];
  let bestPenalty = Infinity;
  for (const move of legal) {
    const penalty = countThirdSidesAfter(state, move);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMoves = [move];
    } else if (penalty === bestPenalty) {
      bestMoves.push(move);
    }
  }

  if (bestMoves.length === 1) {
    return bestMoves[0];
  }

  let bestMove = bestMoves[0];
  let minOpponentCapture = Infinity;

  for (const move of bestMoves) {
    const nextState = makeMove(state, move);
    const opponentCapture = simulateGreedyCapture(nextState);
    if (opponentCapture < minOpponentCapture) {
      minOpponentCapture = opponentCapture;
      bestMove = move;
    }
  }

  return bestMove;
};

const forcedRun = (state: GameState): { state: GameState; boxesCaptured: number } => {
  let currentState = state;
  let totalCaptured = 0;
  const maxIterations = 200;
  let iterations = 0;
  const capturingPlayer = state.currentPlayer;

  while (iterations < maxIterations) {
    if (currentState.currentPlayer !== capturingPlayer) break;

    const legal = getAllAvailableLines(currentState);
    if (legal.length === 0) break;

    let foundScoring = false;
    for (const move of legal) {
      const boxesCompleted = getBoxesCompletedByMove(currentState, move);
      if (boxesCompleted > 0) {
        totalCaptured += boxesCompleted;
        currentState = makeMove(currentState, move);
        foundScoring = true;
        break;
      }
    }

    if (!foundScoring) break;
    iterations++;
  }

  return { state: currentState, boxesCaptured: totalCaptured };
};

const scoreRunValueAfter = (state: GameState, move: Line): number => {
  const s1 = makeMove(state, move);
  const { state: s2, boxesCaptured: gained } = forcedRun(s1);
  const { boxesCaptured: oppGained } = forcedRun(s2);
  return gained - oppGained;
};

const estimateOpponentCapture = (state: GameState, move: Line): number => {
  const s1 = makeMove(state, move);
  const { state: s2 } = forcedRun(s1);
  if (s2.gameOver) {
    return 0;
  }
  const { boxesCaptured: oppGained } = forcedRun(s2);
  if (oppGained === 0) {
    return 0;
  }
  return oppGained + simulateGreedyCapture(s2);
};

const hardSafeHeuristic = (state: GameState, move: Line): number => {
  const adjacentBoxes = getAdjacentBoxes(state, move);
  const touch = adjacentBoxes.length;
  let score = 0;

  if (touch === 0) {
    score += 50;
  } else if (touch === 1) {
    score += 15;
  }

  for (const box of adjacentBoxes) {
    const sides = countBoxSides(state, box);
    const afterSides = sides + 1;
    if (afterSides === 2) {
      score -= 12;
    } else if (afterSides === 3) {
      score -= 9999;
    } else if (afterSides === 4) {
      score += 30;
    }
  }

  const tempState = makeMove(state, move);
  const futureSafe = getAllAvailableLines(tempState).filter(m => !createsThirdSide(tempState, m));
  score += futureSafe.length * 0.5;

  return score;
};

const getSafeMoves = (state: GameState): Line[] => {
  const legal = getAllAvailableLines(state);
  return legal.filter(move => !createsThirdSide(state, move));
};

const topKByHeuristic = (state: GameState, moves: Line[], k: number): Line[] => {
  const scored = moves.map(move => ({
    move,
    score: hardSafeHeuristic(state, move)
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k).map(s => s.move);
};

const topKByLeastDamage = (state: GameState, moves: Line[], k: number): Line[] => {
  const scored = moves.map(move => {
    const thirdSidesCreated = countThirdSidesAfter(state, move);
    const nextState = makeMove(state, move);
    const { boxesCaptured: oppCapture } = forcedRun(nextState);
    return {
      move,
      damage: thirdSidesCreated * 100 + oppCapture
    };
  });
  scored.sort((a, b) => a.damage - b.damage);
  return scored.slice(0, k).map(s => s.move);
};

const evaluateForcedMinimax = (
  state: GameState,
  depth: number,
  originalPlayer: number,
  budget: { nodes: number; maxNodes: number; deadline: number }
): number => {
  const getScore = (s: GameState): number => {
    const myScore = originalPlayer === 1 ? s.player1Score : s.player2Score;
    const oppScore = originalPlayer === 1 ? s.player2Score : s.player1Score;
    return myScore - oppScore;
  };

  budget.nodes += 1;
  if (budget.nodes >= budget.maxNodes || Date.now() >= budget.deadline) {
    return getScore(state);
  }

  if (depth === 0 || state.gameOver) {
    return getScore(state);
  }

  const legal = getAllAvailableLines(state);
  if (legal.length === 0) {
    return getScore(state);
  }

  let currentState = state;
  const scoring = legal.filter(m => getBoxesCompletedByMove(currentState, m) > 0);
  if (scoring.length > 0) {
    const { state: afterRun } = forcedRun(currentState);
    currentState = afterRun;
  }

  if (currentState.gameOver) {
    return getScore(currentState);
  }

  const remainingLegal = getAllAvailableLines(currentState);
  if (remainingLegal.length === 0) {
    return getScore(currentState);
  }

  const currentPlayer = currentState.currentPlayer;
  const isMaximizing = currentPlayer === originalPlayer;

  const safe = getSafeMoves(currentState);
  let candidates: Line[];
  if (safe.length > 0) {
    candidates = topKByHeuristic(currentState, safe, 10);
  } else {
    candidates = topKByLeastDamage(currentState, remainingLegal, 10);
  }

  let best = isMaximizing ? -Infinity : Infinity;

  for (const m of candidates) {
    const s1 = makeMove(currentState, m);
    const { state: s2 } = forcedRun(s1);
    const val = evaluateForcedMinimax(s2, depth - 1, originalPlayer, budget);

    if (isMaximizing) {
      best = Math.max(best, val);
    } else {
      best = Math.min(best, val);
    }
  }

  return best;
};

const getHardAIDepth = (gridSize: number, legalMoves: number): number => {
  if (gridSize >= 7) return 5;
  if (gridSize >= 6) return 6;
  if (legalMoves > 120) return 6;
  return 7;
};

const hardAI = (state: GameState): Line | null => {
  const legal = getAllAvailableLines(state);
  if (legal.length === 0) return null;

  const me = state.currentPlayer;
  const depth = getHardAIDepth(state.gridSize, legal.length);
  const budget = {
    nodes: 0,
    maxNodes: state.gridSize >= 7 ? 5000 : 8000,
    deadline: Date.now() + 120
  };

  const scoringMoves = legal.filter(m => getBoxesCompletedByMove(state, m) > 0);
  const hasSafeMoves = getSafeMoves(state).length > 0;

  let candidates: Line[];
  if (scoringMoves.length > 0) {
    candidates = scoringMoves;
  } else if (hasSafeMoves) {
    candidates = topKByHeuristic(state, legal, state.gridSize >= 7 ? 10 : 12);
  } else {
    candidates = topKByLeastDamage(state, legal, state.gridSize >= 7 ? 10 : 12);
  }

  let bestMove = candidates[0] ?? legal[0];
  let bestVal = -Infinity;

  for (const move of candidates) {
    const baseScore = scoringMoves.length > 0 ? scoreRunValueAfter(state, move) * 2 : 0;
    const opponentPenalty = hasSafeMoves ? 0 : estimateOpponentCapture(state, move) * 2.5;
    const s1 = makeMove(state, move);
    const { state: s2 } = forcedRun(s1);
    const val = evaluateForcedMinimax(s2, depth, me, budget) + baseScore - opponentPenalty;

    if (val > bestVal) {
      bestVal = val;
      bestMove = move;
    }
  }

  return bestMove;
};

export const getAIMove = (state: GameState, difficulty: AIDifficulty): Line | null => {
  let move: Line | null = null;

  switch (difficulty) {
    case 'easy':
      move = easyAI(state);
      break;
    case 'medium':
      move = mediumAI(state);
      break;
    case 'hard':
      move = hardAI(state);
      break;
    case 'extreme':
      move = hardAI(state);
      break;
    default:
      move = null;
  }

  if (move) {
    return move;
  }

  const fallbackMoves = getAllAvailableLines(state);
  if (fallbackMoves.length === 0) {
    return null;
  }

  return randomChoice(fallbackMoves);
};
