import { GameState, Line, Point, makeMove } from './gameLogic';
import { AIDifficulty } from '../App';
import {
  lineToString,
  countBoxSides,
  getAdjacentBoxes,
  getBoxesCompletedByMove,
  createsThirdSide,
} from './boxUtils';
import {
  analyzeGame,
  shouldDoubleDeal,
  evaluateChainControl,
  countOpenChains,
} from './chainAnalysis';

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
    if (!createsThirdSide(state, move)) {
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

const getSafeMoves = (state: GameState): Line[] => {
  const legal = getAllAvailableLines(state);
  return legal.filter(move => !createsThirdSide(state, move));
};

const greedyCaptureRun = (state: GameState): { state: GameState; boxesCaptured: number; capturingPlayer: number } => {
  let currentState = state;
  let totalCaptured = 0;
  const maxIterations = 200;
  let iterations = 0;
  const capturingPlayer = state.currentPlayer;

  while (iterations < maxIterations) {
    if (currentState.currentPlayer !== capturingPlayer) break;
    if (currentState.gameOver) break;

    const legal = getAllAvailableLines(currentState);
    if (legal.length === 0) break;

    let bestMove: Line | null = null;
    let bestBoxes = 0;
    for (const move of legal) {
      const boxesCompleted = getBoxesCompletedByMove(currentState, move);
      if (boxesCompleted > bestBoxes) {
        bestBoxes = boxesCompleted;
        bestMove = move;
      }
    }

    if (!bestMove) break;

    totalCaptured += bestBoxes;
    currentState = makeMove(currentState, bestMove);
    iterations++;
  }

  return { state: currentState, boxesCaptured: totalCaptured, capturingPlayer };
};

const hardSafeHeuristic = (state: GameState, move: Line): number => {
  const adjacentBoxes = getAdjacentBoxes(state, move);
  let score = 0;

  if (adjacentBoxes.length === 1) {
    score += 10;
  }

  for (const box of adjacentBoxes) {
    const sides = countBoxSides(state, box);
    if (sides === 0) {
      score += 10;
    } else if (sides === 1) {
      score -= 15;
    }
  }

  const tempState = makeMove(state, move);
  const futureSafe = getSafeMoves(tempState);
  score += futureSafe.length * 2;

  return score;
};

const topKSafeMoves = (state: GameState, safeMoves: Line[], k: number): Line[] => {
  const scored: { move: Line; score: number }[] = [];

  for (const move of safeMoves) {
    const score = hardSafeHeuristic(state, move);
    scored.push({ move, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k).map(s => s.move);
};

const scoreDiff = (state: GameState, originalPlayer: number): number => {
  const myScore = originalPlayer === 1 ? state.player1Score : state.player2Score;
  const oppScore = originalPlayer === 1 ? state.player2Score : state.player1Score;
  return myScore - oppScore;
};

const getChainLength = (state: GameState, startBox: Point, visited: Set<string>): number => {
  const boxKey = `${startBox.row},${startBox.col}`;
  if (visited.has(boxKey)) return 0;

  const sides = countBoxSides(state, startBox);
  if (sides < 2) return 0;

  visited.add(boxKey);
  let length = 1;

  const neighbors: Point[] = [
    { row: startBox.row - 1, col: startBox.col },
    { row: startBox.row + 1, col: startBox.col },
    { row: startBox.row, col: startBox.col - 1 },
    { row: startBox.row, col: startBox.col + 1 }
  ];

  for (const neighbor of neighbors) {
    if (neighbor.row < 0 || neighbor.row >= state.gridSize ||
        neighbor.col < 0 || neighbor.col >= state.gridSize) {
      continue;
    }

    const neighborSides = countBoxSides(state, neighbor);
    if (neighborSides >= 2) {
      length += getChainLength(state, neighbor, visited);
    }
  }

  return length;
};

const estimateChainSizeOpened = (state: GameState, move: Line): number => {
  const adjacentBoxes = getAdjacentBoxes(state, move);
  let maxChainSize = 0;

  for (const box of adjacentBoxes) {
    if (countBoxSides(state, box) === 2) {
      const visited = new Set<string>();
      const chainSize = getChainLength(state, box, visited);
      maxChainSize = Math.max(maxChainSize, chainSize);
    }
  }

  return maxChainSize;
};

const evaluateForcedMove = (
  state: GameState,
  move: Line,
  originalPlayer: number
): number => {
  const chainSize = estimateChainSizeOpened(state, move);
  const afterMove = makeMove(state, move);
  const { boxesCaptured: nextPlayerGain, capturingPlayer } = greedyCaptureRun(afterMove);

  const gainForOriginal = capturingPlayer === originalPlayer ? nextPlayerGain : -nextPlayerGain;
  return gainForOriginal - chainSize;
};

const rolloutEndgameMinimax = (
  state: GameState,
  initialMove: Line,
  depth: number,
  originalPlayer: number
): number => {
  let currentState = makeMove(state, initialMove);
  let currentDepth = 0;

  while (currentDepth < depth && !currentState.gameOver) {
    const { state: afterCapture } = greedyCaptureRun(currentState);
    currentState = afterCapture;

    if (currentState.gameOver) break;

    const legal = getAllAvailableLines(currentState);
    if (legal.length === 0) break;

    const safe = getSafeMoves(currentState);
    const isMaximizing = currentState.currentPlayer === originalPlayer;

    if (safe.length > 0) {
      let bestSafe = safe[0];
      let bestValue = isMaximizing ? -Infinity : Infinity;

      for (const m of safe) {
        const nextState = makeMove(currentState, m);
        const value = scoreDiff(nextState, originalPlayer);
        if (isMaximizing) {
          if (value > bestValue) {
            bestValue = value;
            bestSafe = m;
          }
        } else {
          if (value < bestValue) {
            bestValue = value;
            bestSafe = m;
          }
        }
      }
      currentState = makeMove(currentState, bestSafe);
    } else {
      let bestMove = legal[0];
      let bestValue = isMaximizing ? -Infinity : Infinity;

      for (const m of legal) {
        const value = evaluateForcedMove(currentState, m, originalPlayer);

        if (isMaximizing) {
          if (value > bestValue) {
            bestValue = value;
            bestMove = m;
          }
        } else {
          if (value < bestValue) {
            bestValue = value;
            bestMove = m;
          }
        }
      }
      currentState = makeMove(currentState, bestMove);
    }

    currentDepth++;
  }

  while (!currentState.gameOver) {
    const { state: afterCapture, boxesCaptured } = greedyCaptureRun(currentState);
    if (boxesCaptured === 0) break;
    currentState = afterCapture;
  }

  return scoreDiff(currentState, originalPlayer);
};

const evaluateMoveWithChainTheory = (
  state: GameState,
  move: Line,
  originalPlayer: number,
  depth: number
): number => {
  const nextState = makeMove(state, move);
  const boxesScored = getBoxesCompletedByMove(state, move);

  let score = boxesScored * 100;

  if (boxesScored > 0 && nextState.currentPlayer === originalPlayer) {
    score += 50;
  }

  const analysis = analyzeGame(nextState);

  if (analysis.controlPlayer === originalPlayer) {
    score += 30 + analysis.longChains * 10;
  } else if (analysis.controlPlayer !== null) {
    score -= 30 + analysis.longChains * 10;
  }

  const chainControl = evaluateChainControl(nextState, originalPlayer);
  score += chainControl * 0.5;

  const rolloutScore = rolloutEndgameMinimax(state, move, depth, originalPlayer);
  score += rolloutScore * 2;

  return score;
};

const findDoubleDealOpportunity = (state: GameState): Line | null => {
  const legal = getAllAvailableLines(state);
  const analysis = analyzeGame(state);

  for (const chain of analysis.chains) {
    if (chain.length >= 3 && chain.openEnds > 0) {
      const hasThreeSided = chain.boxes.some(b => countBoxSides(state, b) === 3);
      if (!hasThreeSided) continue;

      if (shouldDoubleDeal(state, chain.length)) {
        for (const move of legal) {
          const adjacent = getAdjacentBoxes(state, move);
          for (const box of chain.boxes.slice(-2)) {
            const matches = adjacent.some(adj =>
              adj.row === box.row && adj.col === box.col && countBoxSides(state, adj) === 3
            );
            if (matches) {
              const nextState = makeMove(state, move);
              const futureMoves = getScoringMovesInState(nextState);
              if (futureMoves.length >= 2) {
                return move;
              }
            }
          }
        }
      }
    }
  }

  return null;
};

const hardAI = (state: GameState): Line | null => {
  const legal = getAllAvailableLines(state);
  if (legal.length === 0) return null;

  const originalPlayer = state.currentPlayer;
  const depth = state.gridSize >= 7 ? 8 : 10;

  const scoringMoves: { move: Line; boxes: number; futureScoring: number; chainContinues: boolean }[] = [];
  for (const move of legal) {
    const boxesCompleted = getBoxesCompletedByMove(state, move);
    if (boxesCompleted > 0) {
      const nextState = makeMove(state, move);
      const futureScoringMoves = getScoringMovesInState(nextState);
      const chainContinues = futureScoringMoves.length > 0 && nextState.currentPlayer === originalPlayer;
      scoringMoves.push({ move, boxes: boxesCompleted, futureScoring: futureScoringMoves.length, chainContinues });
    }
  }

  if (scoringMoves.length > 0) {
    const { long: longChains } = countOpenChains(state);

    if (longChains >= 2) {
      const currentChain = scoringMoves.filter(m => m.chainContinues);
      if (currentChain.length > 0) {
        const totalInChain = currentChain.reduce((sum, m) => sum + m.futureScoring, 0);

        if (totalInChain >= 2 && shouldDoubleDeal(state, totalInChain + 1)) {
          const doubleDeal = findDoubleDealOpportunity(state);
          if (doubleDeal) {
            return doubleDeal;
          }
        }
      }
    }

    scoringMoves.sort((a, b) => {
      if (a.chainContinues !== b.chainContinues) {
        return a.chainContinues ? -1 : 1;
      }
      if (b.boxes !== a.boxes) return b.boxes - a.boxes;
      return b.futureScoring - a.futureScoring;
    });
    return scoringMoves[0].move;
  }

  const safe = getSafeMoves(state);
  if (safe.length > 0) {
    const numCandidates = Math.min(safe.length, state.gridSize >= 7 ? 8 : 10);
    const candidates = topKSafeMoves(state, safe, numCandidates);

    let bestMove = candidates[0];
    let bestValue = -Infinity;

    for (const move of candidates) {
      const value = evaluateMoveWithChainTheory(state, move, originalPlayer, depth);
      if (value > bestValue) {
        bestValue = value;
        bestMove = move;
      }
    }

    return bestMove;
  }

  let bestMove = legal[0];
  let bestValue = -Infinity;

  for (const move of legal) {
    const value = evaluateMoveWithChainTheory(state, move, originalPlayer, depth);
    if (value > bestValue) {
      bestValue = value;
      bestMove = move;
    }
  }

  return bestMove;
};

export const getAIMove = (state: GameState, difficulty: AIDifficulty): Line | null => {
  switch (difficulty) {
    case 'easy':
      return easyAI(state);
    case 'medium':
      return mediumAI(state);
    case 'hard':
      return hardAI(state);
    default:
      return null;
  }
};
