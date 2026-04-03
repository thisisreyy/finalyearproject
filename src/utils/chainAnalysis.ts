import { GameState, Line, Point, makeMove } from './gameLogic';
import { countBoxSides, getAdjacentBoxes, lineToString, getBoxesCompletedByMove, createsThirdSide } from './boxUtils';
import { getAllAvailableLines } from './ai';

export interface ChainInfo {
  boxes: Point[];
  length: number;
  isLoop: boolean;
  openEnds: number;
}

export interface GameAnalysis {
  chains: ChainInfo[];
  longChains: number;
  shortChains: number;
  loops: number;
  totalBoxesInChains: number;
  controlPlayer: 1 | 2 | null;
}

const getBoxKey = (box: Point): string => `${box.row},${box.col}`;

const areBoxesAdjacent = (box1: Point, box2: Point): boolean => {
  const rowDiff = Math.abs(box1.row - box2.row);
  const colDiff = Math.abs(box1.col - box2.col);
  return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
};

const getSharedEdge = (state: GameState, box1: Point, box2: Point): Line | null => {
  if (!areBoxesAdjacent(box1, box2)) return null;

  if (box1.row === box2.row) {
    const col = Math.max(box1.col, box2.col);
    return {
      from: { row: box1.row, col },
      to: { row: box1.row + 1, col }
    };
  } else {
    const row = Math.max(box1.row, box2.row);
    return {
      from: { row, col: box1.col },
      to: { row, col: box1.col + 1 }
    };
  }
};

const isEdgeOpen = (state: GameState, box1: Point, box2: Point): boolean => {
  const edge = getSharedEdge(state, box1, box2);
  if (!edge) return false;
  return !state.lines.has(lineToString(edge));
};

const findChains = (state: GameState): ChainInfo[] => {
  const chains: ChainInfo[] = [];
  const visited = new Set<string>();
  const gridSize = state.gridSize;

  const getThreeSidedBoxes = (): Point[] => {
    const boxes: Point[] = [];
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const box = { row, col };
        if (countBoxSides(state, box) === 3) {
          boxes.push(box);
        }
      }
    }
    return boxes;
  };

  const getTwoSidedBoxes = (): Point[] => {
    const boxes: Point[] = [];
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const box = { row, col };
        if (countBoxSides(state, box) === 2) {
          boxes.push(box);
        }
      }
    }
    return boxes;
  };

  const getNeighborsInChain = (box: Point, minSides: number): Point[] => {
    const neighbors: Point[] = [];
    const potentialNeighbors = [
      { row: box.row - 1, col: box.col },
      { row: box.row + 1, col: box.col },
      { row: box.row, col: box.col - 1 },
      { row: box.row, col: box.col + 1 }
    ];

    for (const neighbor of potentialNeighbors) {
      if (neighbor.row < 0 || neighbor.row >= gridSize ||
          neighbor.col < 0 || neighbor.col >= gridSize) {
        continue;
      }

      const sides = countBoxSides(state, neighbor);
      if (sides >= minSides && isEdgeOpen(state, box, neighbor)) {
        neighbors.push(neighbor);
      }
    }

    return neighbors;
  };

  const buildChain = (startBox: Point): ChainInfo | null => {
    const startKey = getBoxKey(startBox);
    if (visited.has(startKey)) return null;

    const chainBoxes: Point[] = [];
    const queue: Point[] = [startBox];
    const inQueue = new Set<string>([startKey]);
    let openEnds = 0;

    while (queue.length > 0) {
      const current = queue.shift()!;
      const currentKey = getBoxKey(current);

      if (visited.has(currentKey)) continue;
      visited.add(currentKey);
      chainBoxes.push(current);

      const currentSides = countBoxSides(state, current);
      const neighbors = getNeighborsInChain(current, 2);

      const unvisitedNeighbors = neighbors.filter(n => !visited.has(getBoxKey(n)));

      if (currentSides === 3 && unvisitedNeighbors.length === 0) {
        openEnds++;
      }

      for (const neighbor of neighbors) {
        const neighborKey = getBoxKey(neighbor);
        if (!visited.has(neighborKey) && !inQueue.has(neighborKey)) {
          queue.push(neighbor);
          inQueue.add(neighborKey);
        }
      }
    }

    if (chainBoxes.length === 0) return null;

    const isLoop = openEnds === 0 && chainBoxes.length >= 4;

    return {
      boxes: chainBoxes,
      length: chainBoxes.length,
      isLoop,
      openEnds
    };
  };

  const threeSidedBoxes = getThreeSidedBoxes();
  for (const box of threeSidedBoxes) {
    const chain = buildChain(box);
    if (chain && chain.length > 0) {
      chains.push(chain);
    }
  }

  const twoSidedBoxes = getTwoSidedBoxes();
  for (const box of twoSidedBoxes) {
    if (!visited.has(getBoxKey(box))) {
      const chain = buildChain(box);
      if (chain && chain.length > 0) {
        chains.push(chain);
      }
    }
  }

  return chains;
};

export const analyzeGame = (state: GameState): GameAnalysis => {
  const chains = findChains(state);

  let longChains = 0;
  let shortChains = 0;
  let loops = 0;
  let totalBoxesInChains = 0;

  for (const chain of chains) {
    totalBoxesInChains += chain.length;
    if (chain.isLoop) {
      loops++;
      longChains++;
    } else if (chain.length >= 3) {
      longChains++;
    } else {
      shortChains++;
    }
  }

  let controlPlayer: 1 | 2 | null = null;
  if (longChains > 0) {
    controlPlayer = longChains % 2 === 1 ? 2 : 1;
  }

  return {
    chains,
    longChains,
    shortChains,
    loops,
    totalBoxesInChains,
    controlPlayer
  };
};

export const shouldDoubleDeal = (state: GameState, chainLength: number): boolean => {
  const analysis = analyzeGame(state);

  const remainingLongChains = analysis.chains.filter(c =>
    (c.length >= 3 || c.isLoop) && c.openEnds > 0
  ).length;

  if (remainingLongChains <= 1) {
    return false;
  }

  if (chainLength <= 2) {
    return false;
  }

  const scoreDiff = state.currentPlayer === 1
    ? state.player1Score - state.player2Score
    : state.player2Score - state.player1Score;

  if (scoreDiff > chainLength) {
    return false;
  }

  return remainingLongChains % 2 === 0;
};

export const evaluateChainControl = (state: GameState, player: number): number => {
  const analysis = analyzeGame(state);
  let score = 0;

  if (analysis.controlPlayer === player) {
    score += 50;
  } else if (analysis.controlPlayer !== null) {
    score -= 50;
  }

  for (const chain of analysis.chains) {
    if (chain.openEnds > 0) {
      const chainValue = chain.length;
      if (analysis.controlPlayer === player) {
        score += chainValue * 2;
      } else {
        score -= chainValue * 2;
      }
    }
  }

  return score;
};

export const getDoubleDealMove = (state: GameState, chainBoxes: Point[]): Line | null => {
  if (chainBoxes.length < 3) return null;

  const legal = getAllAvailableLines(state);

  for (const box of chainBoxes.slice(0, -2)) {
    for (const move of legal) {
      const adjacent = getAdjacentBoxes(state, move);
      const isInChain = adjacent.some(adj =>
        adj.row === box.row && adj.col === box.col
      );

      if (isInChain && countBoxSides(state, box) === 3) {
        return move;
      }
    }
  }

  return null;
};

export const countOpenChains = (state: GameState): { long: number; short: number } => {
  const analysis = analyzeGame(state);
  let longCount = 0;
  let shortCount = 0;

  for (const chain of analysis.chains) {
    if (chain.openEnds > 0 || chain.boxes.some(b => countBoxSides(state, b) === 3)) {
      if (chain.length >= 3 || chain.isLoop) {
        longCount++;
      } else {
        shortCount++;
      }
    }
  }

  return { long: longCount, short: shortCount };
};
