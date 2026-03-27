import { runBatch } from './simulator';
import { BatchResult, MirrorTestResult } from './types';

const ODD_GRID_SIZES = [3, 5, 7];

export const runHardVsMediumAsPlayer1 = (numGames: number = 20): BatchResult[] => {
  const results: BatchResult[] = [];
  for (const gridSize of ODD_GRID_SIZES) {
    results.push(runBatch(
      `Hard AI (P1) vs Medium AI - ${gridSize}x${gridSize}`,
      'hard',
      'medium',
      numGames,
      gridSize
    ));
  }
  return results;
};

export const runHardVsMediumAsPlayer2 = (numGames: number = 20): BatchResult[] => {
  const results: BatchResult[] = [];
  for (const gridSize of ODD_GRID_SIZES) {
    results.push(runBatch(
      `Hard AI (P2) vs Medium AI - ${gridSize}x${gridSize}`,
      'medium',
      'hard',
      numGames,
      gridSize
    ));
  }
  return results;
};

export const runMirrorConsistencyTest = (numGames: number = 10): MirrorTestResult[] => {
  const results: MirrorTestResult[] = [];

  for (const gridSize of ODD_GRID_SIZES) {
    console.log('\n' + '='.repeat(60));
    console.log(`MIRROR CONSISTENCY TEST - ${gridSize}x${gridSize}`);
    console.log('='.repeat(60));

    const normalBatch = runBatch(
      `Mirror Test - Hard(P1) vs Medium(P2) - ${gridSize}x${gridSize}`,
      'hard',
      'medium',
      numGames,
      gridSize
    );

    const mirroredBatch = runBatch(
      `Mirror Test - Medium(P1) vs Hard(P2) - ${gridSize}x${gridSize}`,
      'medium',
      'hard',
      numGames,
      gridSize
    );

    const hardWinsNormal = normalBatch.player1Wins;
    const hardWinsMirrored = mirroredBatch.player2Wins;

    const totalHardWins = hardWinsNormal + hardWinsMirrored;
    const totalGames = numGames * 2;
    const overallHardWinRate = totalHardWins / totalGames;

    const winRateDiff = Math.abs(
      (hardWinsNormal / numGames) - (hardWinsMirrored / numGames)
    );

    const consistencyScore = Math.max(0, 1 - winRateDiff);

    let analysis = '';
    if (consistencyScore >= 0.8) {
      analysis = 'EXCELLENT: Hard AI performs consistently regardless of player position.';
    } else if (consistencyScore >= 0.6) {
      analysis = 'GOOD: Hard AI shows minor variance between player positions.';
    } else if (consistencyScore >= 0.4) {
      analysis = 'FAIR: Hard AI shows moderate position-dependent performance.';
    } else {
      analysis = 'POOR: Hard AI performance varies significantly by player position. Investigation needed.';
    }

    analysis += `\n  Hard AI win rate as P1: ${((hardWinsNormal / numGames) * 100).toFixed(1)}%`;
    analysis += `\n  Hard AI win rate as P2: ${((hardWinsMirrored / numGames) * 100).toFixed(1)}%`;
    analysis += `\n  Overall Hard AI win rate: ${(overallHardWinRate * 100).toFixed(1)}%`;

    console.log('\n' + '-'.repeat(40));
    console.log('Mirror Test Analysis:');
    console.log(`  Consistency Score: ${(consistencyScore * 100).toFixed(1)}%`);
    console.log(`  ${analysis}`);

    results.push({
      testName: `Mirror Consistency Test - ${gridSize}x${gridSize}`,
      normalBatch,
      mirroredBatch,
      consistencyScore,
      analysis,
    });
  }

  return results;
};

export const runAllBatchTests = (gamesPerBatch: number = 20): {
  batches: BatchResult[];
  mirrorTests: MirrorTestResult[];
} => {
  console.log('\n' + '='.repeat(60));
  console.log('RUNNING ALL BATCH TESTS (3x3, 5x5, 7x7 grids)');
  console.log('='.repeat(60));

  const batches: BatchResult[] = [];

  batches.push(...runHardVsMediumAsPlayer1(gamesPerBatch));
  batches.push(...runHardVsMediumAsPlayer2(gamesPerBatch));

  const mirrorTests = runMirrorConsistencyTest(Math.floor(gamesPerBatch / 2));

  return {
    batches,
    mirrorTests,
  };
};
