import { runBatch } from './simulator';
import { BatchResult, MirrorTestResult } from './types';

export const runHardVsMediumAsPlayer1 = (numGames: number = 20): BatchResult => {
  return runBatch(
    'Hard AI as Player 1 vs Medium AI',
    'hard',
    'medium',
    numGames,
    4
  );
};

export const runHardVsMediumAsPlayer2 = (numGames: number = 20): BatchResult => {
  return runBatch(
    'Hard AI as Player 2 vs Medium AI',
    'medium',
    'hard',
    numGames,
    4
  );
};

export const runMirrorConsistencyTest = (numGames: number = 10): MirrorTestResult => {
  console.log('\n' + '='.repeat(60));
  console.log('MIRROR CONSISTENCY TEST');
  console.log('='.repeat(60));

  const normalBatch = runBatch(
    'Mirror Test - Hard(P1) vs Medium(P2)',
    'hard',
    'medium',
    numGames,
    4
  );

  const mirroredBatch = runBatch(
    'Mirror Test - Medium(P1) vs Hard(P2)',
    'medium',
    'hard',
    numGames,
    4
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

  return {
    testName: 'Mirror Consistency Test',
    normalBatch,
    mirroredBatch,
    consistencyScore,
    analysis,
  };
};

export const runAllBatchTests = (gamesPerBatch: number = 20): {
  batches: BatchResult[];
  mirrorTests: MirrorTestResult[];
} => {
  console.log('\n' + '='.repeat(60));
  console.log('RUNNING ALL BATCH TESTS');
  console.log('='.repeat(60));

  const batches: BatchResult[] = [];

  batches.push(runHardVsMediumAsPlayer1(gamesPerBatch));
  batches.push(runHardVsMediumAsPlayer2(gamesPerBatch));

  const mirrorTest = runMirrorConsistencyTest(Math.floor(gamesPerBatch / 2));

  return {
    batches,
    mirrorTests: [mirrorTest],
  };
};
