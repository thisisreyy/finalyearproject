import { GameState, Line, makeMove } from './gameLogic';
import { getBoxesCompletedByMove } from './boxUtils';
import { getAllAvailableLines } from './ai';

interface MCTSNode {
  state: GameState;
  parent: MCTSNode | null;
  children: MCTSNode[];
  move: Line | null;
  visits: number;
  wins: number;
  untriedMoves: Line[];
  playerJustMoved: number;
}

const createNode = (state: GameState, parent: MCTSNode | null, move: Line | null): MCTSNode => {
  const playerJustMoved = parent ? parent.state.currentPlayer : (state.currentPlayer === 1 ? 2 : 1);
  return {
    state,
    parent,
    children: [],
    move,
    visits: 0,
    wins: 0,
    untriedMoves: getAllAvailableLines(state),
    playerJustMoved,
  };
};

const ucb1 = (node: MCTSNode, parentVisits: number, explorationConstant: number): number => {
  if (node.visits === 0) return Infinity;
  const exploitation = node.wins / node.visits;
  const exploration = explorationConstant * Math.sqrt(Math.log(parentVisits) / node.visits);
  return exploitation + exploration;
};

const selectChild = (node: MCTSNode, explorationConstant: number): MCTSNode => {
  let bestChild = node.children[0];
  let bestValue = -Infinity;

  for (const child of node.children) {
    const value = ucb1(child, node.visits, explorationConstant);
    if (value > bestValue) {
      bestValue = value;
      bestChild = child;
    }
  }

  return bestChild;
};

const expand = (node: MCTSNode): MCTSNode => {
  const moveIndex = Math.floor(Math.random() * node.untriedMoves.length);
  const move = node.untriedMoves[moveIndex];
  node.untriedMoves.splice(moveIndex, 1);

  const newState = makeMove(node.state, move);
  const childNode = createNode(newState, node, move);
  node.children.push(childNode);

  return childNode;
};

const simulateRandomPlayout = (state: GameState): { player1Score: number; player2Score: number } => {
  let currentState = state;
  let iterations = 0;
  const maxIterations = 500;

  while (!currentState.gameOver && iterations < maxIterations) {
    const moves = getAllAvailableLines(currentState);
    if (moves.length === 0) break;

    const scoringMoves: Line[] = [];
    for (const move of moves) {
      if (getBoxesCompletedByMove(currentState, move) > 0) {
        scoringMoves.push(move);
      }
    }

    let selectedMove: Line;
    if (scoringMoves.length > 0) {
      selectedMove = scoringMoves[Math.floor(Math.random() * scoringMoves.length)];
    } else {
      selectedMove = moves[Math.floor(Math.random() * moves.length)];
    }

    currentState = makeMove(currentState, selectedMove);
    iterations++;
  }

  return { player1Score: currentState.player1Score, player2Score: currentState.player2Score };
};

const simulateWithHeuristics = (state: GameState): { player1Score: number; player2Score: number } => {
  let currentState = state;
  let iterations = 0;
  const maxIterations = 500;

  while (!currentState.gameOver && iterations < maxIterations) {
    const moves = getAllAvailableLines(currentState);
    if (moves.length === 0) break;

    const scoringMoves: Line[] = [];
    const safeMoves: Line[] = [];

    for (const move of moves) {
      const boxesCompleted = getBoxesCompletedByMove(currentState, move);
      if (boxesCompleted > 0) {
        scoringMoves.push(move);
      } else if (!createsThirdSideQuick(currentState, move)) {
        safeMoves.push(move);
      }
    }

    let selectedMove: Line;
    if (scoringMoves.length > 0) {
      selectedMove = scoringMoves[Math.floor(Math.random() * scoringMoves.length)];
    } else if (safeMoves.length > 0) {
      selectedMove = safeMoves[Math.floor(Math.random() * safeMoves.length)];
    } else {
      selectedMove = moves[Math.floor(Math.random() * moves.length)];
    }

    currentState = makeMove(currentState, selectedMove);
    iterations++;
  }

  return { player1Score: currentState.player1Score, player2Score: currentState.player2Score };
};

const createsThirdSideQuick = (state: GameState, line: Line): boolean => {
  const isHorizontal = line.from.row === line.to.row;
  const gridSize = state.gridSize;

  if (isHorizontal) {
    const row = line.from.row;
    const col = Math.min(line.from.col, line.to.col);

    if (row > 0) {
      const boxRow = row - 1;
      if (countBoxSidesQuick(state, boxRow, col) === 2) return true;
    }
    if (row < gridSize) {
      if (countBoxSidesQuick(state, row, col) === 2) return true;
    }
  } else {
    const col = line.from.col;
    const row = Math.min(line.from.row, line.to.row);

    if (col > 0) {
      if (countBoxSidesQuick(state, row, col - 1) === 2) return true;
    }
    if (col < gridSize) {
      if (countBoxSidesQuick(state, row, col) === 2) return true;
    }
  }

  return false;
};

const countBoxSidesQuick = (state: GameState, boxRow: number, boxCol: number): number => {
  let count = 0;
  const lines = state.lines;

  const top = `${boxRow},${boxCol}-${boxRow},${boxCol + 1}`;
  const bottom = `${boxRow + 1},${boxCol}-${boxRow + 1},${boxCol + 1}`;
  const left = `${boxRow},${boxCol}-${boxRow + 1},${boxCol}`;
  const right = `${boxRow},${boxCol + 1}-${boxRow + 1},${boxCol + 1}`;

  if (lines.has(top)) count++;
  if (lines.has(bottom)) count++;
  if (lines.has(left)) count++;
  if (lines.has(right)) count++;

  return count;
};

const backpropagate = (node: MCTSNode | null, result: { player1Score: number; player2Score: number }): void => {
  let current = node;
  while (current !== null) {
    current.visits++;

    const myScore = current.playerJustMoved === 1 ? result.player1Score : result.player2Score;
    const oppScore = current.playerJustMoved === 1 ? result.player2Score : result.player1Score;

    if (myScore > oppScore) {
      current.wins += 1;
    } else if (myScore === oppScore) {
      current.wins += 0.5;
    }

    current = current.parent;
  }
};

export const mctsSearch = (
  rootState: GameState,
  iterations: number = 2000,
  explorationConstant: number = 1.41,
  useHeuristics: boolean = true
): Line | null => {
  const moves = getAllAvailableLines(rootState);
  if (moves.length === 0) return null;

  for (const move of moves) {
    if (getBoxesCompletedByMove(rootState, move) > 0) {
      return move;
    }
  }

  const root = createNode(rootState, null, null);

  for (let i = 0; i < iterations; i++) {
    let node = root;

    while (node.untriedMoves.length === 0 && node.children.length > 0) {
      node = selectChild(node, explorationConstant);
    }

    if (node.untriedMoves.length > 0 && !node.state.gameOver) {
      node = expand(node);
    }

    const result = useHeuristics
      ? simulateWithHeuristics(node.state)
      : simulateRandomPlayout(node.state);

    backpropagate(node, result);
  }

  let bestChild: MCTSNode | null = null;
  let bestVisits = -1;

  for (const child of root.children) {
    if (child.visits > bestVisits) {
      bestVisits = child.visits;
      bestChild = child;
    }
  }

  return bestChild?.move ?? null;
};

export const mctsSearchWithTimeLimit = (
  rootState: GameState,
  timeLimitMs: number = 1000,
  explorationConstant: number = 1.41,
  useHeuristics: boolean = true
): Line | null => {
  const moves = getAllAvailableLines(rootState);
  if (moves.length === 0) return null;

  for (const move of moves) {
    if (getBoxesCompletedByMove(rootState, move) > 0) {
      return move;
    }
  }

  const root = createNode(rootState, null, null);
  const startTime = Date.now();
  let iterations = 0;

  while (Date.now() - startTime < timeLimitMs) {
    let node = root;

    while (node.untriedMoves.length === 0 && node.children.length > 0) {
      node = selectChild(node, explorationConstant);
    }

    if (node.untriedMoves.length > 0 && !node.state.gameOver) {
      node = expand(node);
    }

    const result = useHeuristics
      ? simulateWithHeuristics(node.state)
      : simulateRandomPlayout(node.state);

    backpropagate(node, result);
    iterations++;
  }

  let bestChild: MCTSNode | null = null;
  let bestVisits = -1;

  for (const child of root.children) {
    if (child.visits > bestVisits) {
      bestVisits = child.visits;
      bestChild = child;
    }
  }

  return bestChild?.move ?? null;
};
