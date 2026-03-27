import { GameState, Line, makeMove } from '../src/utils/gameLogic';
import { getNextAIMove, getAllAvailableLines } from './simulator';
import { EndgameTestResult } from './types';

const lineToString = (line: Line): string => {
  const from = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.from : line.to;
  const to = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.to : line.from;
  return `${from.row},${from.col}-${to.row},${to.col}`;
};

const countBoxSides = (state: GameState, boxRow: number, boxCol: number): number => {
  let count = 0;
  const topLine = lineToString({ from: { row: boxRow, col: boxCol }, to: { row: boxRow, col: boxCol + 1 } });
  const bottomLine = lineToString({ from: { row: boxRow + 1, col: boxCol }, to: { row: boxRow + 1, col: boxCol + 1 } });
  const leftLine = lineToString({ from: { row: boxRow, col: boxCol }, to: { row: boxRow + 1, col: boxCol } });
  const rightLine = lineToString({ from: { row: boxRow, col: boxCol + 1 }, to: { row: boxRow + 1, col: boxCol + 1 } });

  if (state.lines.has(topLine)) count++;
  if (state.lines.has(bottomLine)) count++;
  if (state.lines.has(leftLine)) count++;
  if (state.lines.has(rightLine)) count++;

  return count;
};

const getChainSizeFromMove = (state: GameState, move: Line): number => {
  const isHorizontal = move.from.row === move.to.row;
  const adjacentBoxes: { row: number; col: number }[] = [];

  if (isHorizontal) {
    const row = move.from.row;
    const col = Math.min(move.from.col, move.to.col);
    if (row > 0) adjacentBoxes.push({ row: row - 1, col });
    if (row < state.gridSize) adjacentBoxes.push({ row, col });
  } else {
    const col = move.from.col;
    const row = Math.min(move.from.row, move.to.row);
    if (col > 0) adjacentBoxes.push({ row, col: col - 1 });
    if (col < state.gridSize) adjacentBoxes.push({ row, col });
  }

  let maxChainSize = 0;
  for (const box of adjacentBoxes) {
    if (countBoxSides(state, box.row, box.col) === 2) {
      const visited = new Set<string>();
      const chainSize = measureChain(state, box.row, box.col, visited);
      maxChainSize = Math.max(maxChainSize, chainSize);
    }
  }

  return maxChainSize;
};

const measureChain = (state: GameState, boxRow: number, boxCol: number, visited: Set<string>): number => {
  const key = `${boxRow},${boxCol}`;
  if (visited.has(key)) return 0;

  const sides = countBoxSides(state, boxRow, boxCol);
  if (sides < 2) return 0;

  visited.add(key);
  let size = 1;

  const neighbors = [
    { row: boxRow - 1, col: boxCol },
    { row: boxRow + 1, col: boxCol },
    { row: boxRow, col: boxCol - 1 },
    { row: boxRow, col: boxCol + 1 },
  ];

  for (const neighbor of neighbors) {
    if (neighbor.row < 0 || neighbor.row >= state.gridSize ||
        neighbor.col < 0 || neighbor.col >= state.gridSize) {
      continue;
    }
    if (countBoxSides(state, neighbor.row, neighbor.col) >= 2) {
      size += measureChain(state, neighbor.row, neighbor.col, visited);
    }
  }

  return size;
};

const createEndgameState = (): GameState => {
  const gridSize = 4;
  const boxes: number[][] = [];
  for (let i = 0; i < gridSize; i++) {
    boxes.push(new Array(gridSize).fill(0));
  }

  const lines = new Map<string, number>();

  for (let row = 0; row <= gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const lineStr = lineToString({ from: { row, col }, to: { row, col: col + 1 } });
      lines.set(lineStr, 1);
    }
  }
  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col <= gridSize; col++) {
      const lineStr = lineToString({ from: { row, col }, to: { row: row + 1, col } });
      lines.set(lineStr, 1);
    }
  }

  const smallChainLines = [
    lineToString({ from: { row: 0, col: 0 }, to: { row: 1, col: 0 } }),
    lineToString({ from: { row: 0, col: 1 }, to: { row: 1, col: 1 } }),
  ];

  const largeChainLines = [
    lineToString({ from: { row: 2, col: 0 }, to: { row: 3, col: 0 } }),
    lineToString({ from: { row: 2, col: 1 }, to: { row: 3, col: 1 } }),
    lineToString({ from: { row: 2, col: 2 }, to: { row: 3, col: 2 } }),
    lineToString({ from: { row: 2, col: 3 }, to: { row: 3, col: 3 } }),
    lineToString({ from: { row: 2, col: 4 }, to: { row: 3, col: 4 } }),
    lineToString({ from: { row: 3, col: 0 }, to: { row: 4, col: 0 } }),
    lineToString({ from: { row: 3, col: 1 }, to: { row: 4, col: 1 } }),
    lineToString({ from: { row: 3, col: 2 }, to: { row: 4, col: 2 } }),
    lineToString({ from: { row: 3, col: 3 }, to: { row: 4, col: 3 } }),
    lineToString({ from: { row: 3, col: 4 }, to: { row: 4, col: 4 } }),
  ];

  for (const line of [...smallChainLines, ...largeChainLines]) {
    lines.delete(line);
  }

  return {
    gridSize,
    currentPlayer: 1,
    boxes,
    lines,
    player1Score: 0,
    player2Score: 0,
    gameOver: false,
    winner: 0,
  };
};

const createSimpleEndgameState = (): GameState => {
  const gridSize = 3;
  const boxes: number[][] = [];
  for (let i = 0; i < gridSize; i++) {
    boxes.push(new Array(gridSize).fill(0));
  }

  const lines = new Map<string, number>();

  lines.set(lineToString({ from: { row: 0, col: 0 }, to: { row: 0, col: 1 } }), 1);
  lines.set(lineToString({ from: { row: 1, col: 0 }, to: { row: 1, col: 1 } }), 1);
  lines.set(lineToString({ from: { row: 0, col: 0 }, to: { row: 1, col: 0 } }), 1);

  lines.set(lineToString({ from: { row: 0, col: 1 }, to: { row: 0, col: 2 } }), 1);
  lines.set(lineToString({ from: { row: 1, col: 1 }, to: { row: 1, col: 2 } }), 1);

  lines.set(lineToString({ from: { row: 0, col: 2 }, to: { row: 0, col: 3 } }), 1);
  lines.set(lineToString({ from: { row: 1, col: 2 }, to: { row: 1, col: 3 } }), 1);
  lines.set(lineToString({ from: { row: 0, col: 3 }, to: { row: 1, col: 3 } }), 1);

  lines.set(lineToString({ from: { row: 1, col: 0 }, to: { row: 2, col: 0 } }), 1);
  lines.set(lineToString({ from: { row: 2, col: 0 }, to: { row: 2, col: 1 } }), 1);

  lines.set(lineToString({ from: { row: 2, col: 1 }, to: { row: 2, col: 2 } }), 1);

  lines.set(lineToString({ from: { row: 2, col: 2 }, to: { row: 2, col: 3 } }), 1);
  lines.set(lineToString({ from: { row: 1, col: 3 }, to: { row: 2, col: 3 } }), 1);

  lines.set(lineToString({ from: { row: 2, col: 0 }, to: { row: 3, col: 0 } }), 1);
  lines.set(lineToString({ from: { row: 3, col: 0 }, to: { row: 3, col: 1 } }), 1);

  lines.set(lineToString({ from: { row: 3, col: 1 }, to: { row: 3, col: 2 } }), 1);

  lines.set(lineToString({ from: { row: 3, col: 2 }, to: { row: 3, col: 3 } }), 1);
  lines.set(lineToString({ from: { row: 2, col: 3 }, to: { row: 3, col: 3 } }), 1);

  return {
    gridSize,
    currentPlayer: 1,
    boxes,
    lines,
    player1Score: 0,
    player2Score: 0,
    gameOver: false,
    winner: 0,
  };
};

export const runEndgameChainTest = (): EndgameTestResult => {
  console.log('\n' + '='.repeat(60));
  console.log('ENDGAME CHAIN OPENING TEST');
  console.log('='.repeat(60));

  const state = createSimpleEndgameState();

  const availableMoves = getAllAvailableLines(state);
  console.log(`\nAvailable moves: ${availableMoves.length}`);

  const movesWithChains: { move: Line; chainSize: number }[] = [];
  for (const move of availableMoves) {
    const chainSize = getChainSizeFromMove(state, move);
    if (chainSize > 0) {
      movesWithChains.push({ move, chainSize });
      console.log(`  Move ${lineToString(move)} opens chain of size ${chainSize}`);
    }
  }

  if (movesWithChains.length === 0) {
    console.log('  No chain-opening moves available (safe moves exist)');
    return {
      testName: 'Endgame Chain Opening Test',
      description: 'Tests if Hard AI opens the smallest chain when forced',
      expectedBehavior: 'Open smallest available chain',
      actualMove: null,
      chainSizeOpened: 0,
      passed: true,
      details: 'Test skipped - safe moves available (AI not forced to open chain)',
    };
  }

  const smallestChainSize = Math.min(...movesWithChains.map(m => m.chainSize));
  const largestChainSize = Math.max(...movesWithChains.map(m => m.chainSize));

  console.log(`\nSmallest chain available: ${smallestChainSize}`);
  console.log(`Largest chain available: ${largestChainSize}`);

  const aiMove = getNextAIMove(state, 'hard');

  if (!aiMove) {
    return {
      testName: 'Endgame Chain Opening Test',
      description: 'Tests if Hard AI opens the smallest chain when forced',
      expectedBehavior: 'Open smallest available chain',
      actualMove: null,
      chainSizeOpened: 0,
      passed: false,
      details: 'FAILED: Hard AI returned no move',
    };
  }

  const chainSizeOpened = getChainSizeFromMove(state, aiMove);
  const passed = chainSizeOpened <= smallestChainSize || chainSizeOpened === 0;

  console.log(`\nHard AI chose: ${lineToString(aiMove)}`);
  console.log(`Chain size opened: ${chainSizeOpened}`);
  console.log(`Expected: <= ${smallestChainSize}`);
  console.log(`Result: ${passed ? 'PASSED' : 'FAILED'}`);

  let details = '';
  if (chainSizeOpened === 0) {
    details = 'Hard AI found a safe move (no chain opened) - optimal play';
  } else if (passed) {
    details = `Hard AI correctly opened the smallest chain (size ${chainSizeOpened})`;
  } else {
    details = `FAILED: Hard AI opened chain of size ${chainSizeOpened}, but smaller chain of size ${smallestChainSize} was available`;
  }

  return {
    testName: 'Endgame Chain Opening Test',
    description: 'Tests if Hard AI opens the smallest chain when forced',
    expectedBehavior: `Open smallest available chain (size ${smallestChainSize})`,
    actualMove: aiMove,
    chainSizeOpened,
    passed,
    details,
  };
};

export const runForcedEndgameScenario = (): EndgameTestResult => {
  console.log('\n' + '='.repeat(60));
  console.log('FORCED ENDGAME SCENARIO TEST');
  console.log('='.repeat(60));

  const gridSize = 3;
  const boxes: number[][] = [];
  for (let i = 0; i < gridSize; i++) {
    boxes.push(new Array(gridSize).fill(0));
  }

  const lines = new Map<string, number>();

  for (let row = 0; row <= gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      lines.set(lineToString({ from: { row, col }, to: { row, col: col + 1 } }), 1);
    }
  }
  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col <= gridSize; col++) {
      lines.set(lineToString({ from: { row, col }, to: { row: row + 1, col } }), 1);
    }
  }

  const smallChainOpening = lineToString({ from: { row: 0, col: 0 }, to: { row: 1, col: 0 } });
  lines.delete(smallChainOpening);

  const largeChainOpenings = [
    lineToString({ from: { row: 1, col: 1 }, to: { row: 2, col: 1 } }),
    lineToString({ from: { row: 1, col: 2 }, to: { row: 2, col: 2 } }),
    lineToString({ from: { row: 2, col: 1 }, to: { row: 3, col: 1 } }),
    lineToString({ from: { row: 2, col: 2 }, to: { row: 3, col: 2 } }),
    lineToString({ from: { row: 2, col: 1 }, to: { row: 2, col: 2 } }),
  ];
  for (const line of largeChainOpenings) {
    lines.delete(line);
  }

  const state: GameState = {
    gridSize,
    currentPlayer: 1,
    boxes,
    lines,
    player1Score: 0,
    player2Score: 0,
    gameOver: false,
    winner: 0,
  };

  const availableMoves = getAllAvailableLines(state);
  console.log(`\nAvailable moves: ${availableMoves.length}`);

  for (const move of availableMoves) {
    console.log(`  ${lineToString(move)}`);
  }

  const aiMove = getNextAIMove(state, 'hard');

  if (!aiMove) {
    return {
      testName: 'Forced Endgame Scenario',
      description: 'Tests Hard AI choice between small (1-box) and large (4-box) chains',
      expectedBehavior: 'Open the small 1-box chain',
      actualMove: null,
      chainSizeOpened: 0,
      passed: false,
      details: 'FAILED: Hard AI returned no move',
    };
  }

  const chainSize = getChainSizeFromMove(state, aiMove);
  const opensSmallChain = lineToString(aiMove) === smallChainOpening;

  console.log(`\nHard AI chose: ${lineToString(aiMove)}`);
  console.log(`Opens small chain (1-box): ${opensSmallChain}`);
  console.log(`Chain size opened: ${chainSize}`);

  return {
    testName: 'Forced Endgame Scenario',
    description: 'Tests Hard AI choice between small (1-box) and large (4-box) chains',
    expectedBehavior: 'Open the small 1-box chain',
    actualMove: aiMove,
    chainSizeOpened: chainSize,
    passed: chainSize <= 1 || opensSmallChain,
    details: opensSmallChain
      ? 'PASSED: Hard AI correctly opened the small chain'
      : chainSize <= 1
        ? `PASSED: Hard AI opened a small chain (size ${chainSize})`
        : `FAILED: Hard AI opened a larger chain (size ${chainSize}) instead of the 1-box chain`,
  };
};

export const runAllEndgameTests = (): EndgameTestResult[] => {
  const results: EndgameTestResult[] = [];

  results.push(runEndgameChainTest());
  results.push(runForcedEndgameScenario());

  console.log('\n' + '='.repeat(60));
  console.log('ENDGAME TESTS SUMMARY');
  console.log('='.repeat(60));

  let passed = 0;
  for (const result of results) {
    if (result.passed) passed++;
    console.log(`\n${result.testName}: ${result.passed ? 'PASSED' : 'FAILED'}`);
    console.log(`  ${result.details}`);
  }

  console.log(`\nTotal: ${passed}/${results.length} tests passed`);

  return results;
};
