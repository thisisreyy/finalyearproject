import { runMatchup, formatMatchupDetails } from './tournament';
import { AIStrategy } from './types';
import { calculateWinRateAnalysis } from './statistics';

const hardStrategy: AIStrategy = {
  name: 'Hard (Chain Theory)',
  type: 'hard',
  description: 'Rollout minimax with chain detection and double-dealing',
};

const mediumStrategy: AIStrategy = {
  name: 'Medium (Heuristic)',
  type: 'medium',
  description: 'Enhanced heuristic with lookahead',
};

const printHeader = (text: string): void => {
  console.log('\n' + '='.repeat(70));
  console.log(' '.repeat(Math.floor((70 - text.length) / 2)) + text);
  console.log('='.repeat(70) + '\n');
};

const printSection = (text: string): void => {
  console.log('\n' + '-'.repeat(60));
  console.log(text);
  console.log('-'.repeat(60));
};

const formatTime = (ms: number): string => {
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}min`;
};

const main = (): void => {
  printHeader('HARD AI EXPERIMENT: Hard AI vs Medium AI on Large Grids');

  console.log('Configuration:');
  console.log('  - Grid sizes: 6x6, 7x7, 8x8');
  console.log('  - Hard AI uses Chain Theory + Rollout Minimax');
  console.log('  - Games per matchup: 6');
  console.log('  - Both directions tested (Hard as P1, Hard as P2)\n');

  const gridSizes = [6, 7, 8];
  const gamesPerMatchup = 6;

  const allResults: {
    gridSize: number;
    hardAsP1Wins: number;
    hardAsP2Wins: number;
    totalGames: number;
    avgGameTime: number;
    avgMoves: number;
    draws: number;
  }[] = [];

  let overallHardWins = 0;
  let overallMediumWins = 0;
  let overallDraws = 0;
  let overallGames = 0;

  for (const gridSize of gridSizes) {
    printSection(`Testing ${gridSize}x${gridSize} Grid`);

    const startTime = performance.now();

    console.log(`\n  Running: Hard as Player 1 vs Medium as Player 2...`);
    const hardAsP1 = runMatchup(
      hardStrategy,
      mediumStrategy,
      gridSize,
      gamesPerMatchup,
      false,
      (gameNum) => {
        process.stdout.write(`\r    Game ${gameNum}/${gamesPerMatchup}...`);
      }
    );
    console.log('\n' + formatMatchupDetails(hardAsP1));

    console.log(`\n  Running: Medium as Player 1 vs Hard as Player 2...`);
    const hardAsP2 = runMatchup(
      mediumStrategy,
      hardStrategy,
      gridSize,
      gamesPerMatchup,
      false,
      (gameNum) => {
        process.stdout.write(`\r    Game ${gameNum}/${gamesPerMatchup}...`);
      }
    );
    console.log('\n' + formatMatchupDetails(hardAsP2));

    const endTime = performance.now();

    const hardWinsAsP1 = hardAsP1.player1Wins;
    const hardWinsAsP2 = hardAsP2.player2Wins;
    const totalHardWins = hardWinsAsP1 + hardWinsAsP2;
    const totalMediumWins = hardAsP1.player2Wins + hardAsP2.player1Wins;
    const totalDraws = hardAsP1.draws + hardAsP2.draws;
    const totalGames = gamesPerMatchup * 2;

    overallHardWins += totalHardWins;
    overallMediumWins += totalMediumWins;
    overallDraws += totalDraws;
    overallGames += totalGames;

    allResults.push({
      gridSize,
      hardAsP1Wins: hardWinsAsP1,
      hardAsP2Wins: hardWinsAsP2,
      totalGames,
      avgGameTime: (hardAsP1.avgGameTimeMs + hardAsP2.avgGameTimeMs) / 2,
      avgMoves: (hardAsP1.avgGameLengthMoves + hardAsP2.avgGameLengthMoves) / 2,
      draws: totalDraws,
    });

    console.log(`\n  ${gridSize}x${gridSize} Summary:`);
    console.log(`    Hard Total Wins: ${totalHardWins}/${totalGames} (${(totalHardWins/totalGames*100).toFixed(1)}%)`);
    console.log(`    - As Player 1: ${hardWinsAsP1}/${gamesPerMatchup}`);
    console.log(`    - As Player 2: ${hardWinsAsP2}/${gamesPerMatchup}`);
    console.log(`    Medium Wins: ${totalMediumWins}/${totalGames}`);
    console.log(`    Draws: ${totalDraws}/${totalGames}`);
    console.log(`    Time: ${formatTime(endTime - startTime)}`);
  }

  printHeader('OVERALL RESULTS');

  console.log('Results by Grid Size:');
  console.log('-'.repeat(80));
  console.log('Grid  | Hard Wins      | As P1  | As P2  | Medium Wins | Draws | Avg Time');
  console.log('-'.repeat(80));

  for (const r of allResults) {
    const hardWinRate = ((r.hardAsP1Wins + r.hardAsP2Wins) / r.totalGames * 100).toFixed(1);
    const p1Rate = (r.hardAsP1Wins / (r.totalGames / 2) * 100).toFixed(0);
    const p2Rate = (r.hardAsP2Wins / (r.totalGames / 2) * 100).toFixed(0);
    const mediumWins = r.totalGames - r.hardAsP1Wins - r.hardAsP2Wins - r.draws;

    console.log(
      `${r.gridSize}x${r.gridSize}  | ` +
      `${(r.hardAsP1Wins + r.hardAsP2Wins).toString().padStart(4)} (${hardWinRate.padStart(5)}%) | ` +
      `${p1Rate.padStart(4)}%  | ` +
      `${p2Rate.padStart(4)}%  | ` +
      `${mediumWins.toString().padStart(6)}      | ` +
      `${r.draws.toString().padStart(5)} | ` +
      `${formatTime(r.avgGameTime)}`
    );
  }

  console.log('-'.repeat(80));

  const overallHardWinRate = calculateWinRateAnalysis(overallHardWins, overallGames);

  printSection('AGGREGATE STATISTICS');

  console.log(`\nOverall Hard AI Performance:`);
  console.log(`  Total Games: ${overallGames}`);
  console.log(`  Hard Wins: ${overallHardWins} (${(overallHardWinRate.winRate * 100).toFixed(1)}%)`);
  console.log(`  Medium Wins: ${overallMediumWins} (${(overallMediumWins/overallGames*100).toFixed(1)}%)`);
  console.log(`  Draws: ${overallDraws} (${(overallDraws/overallGames*100).toFixed(1)}%)`);
  console.log(`  95% CI: [${(overallHardWinRate.confidenceInterval95.lower * 100).toFixed(1)}%, ${(overallHardWinRate.confidenceInterval95.upper * 100).toFixed(1)}%]`);

  console.log('\nPerformance by Grid Size:');
  for (const r of allResults) {
    const wins = r.hardAsP1Wins + r.hardAsP2Wins;
    const winRate = (wins / r.totalGames * 100).toFixed(1);
    console.log(`  ${r.gridSize}x${r.gridSize}: ${winRate}% win rate, ${r.avgMoves.toFixed(0)} avg moves, ${formatTime(r.avgGameTime)} avg game time`);
  }

  printSection('KEY FINDINGS');

  const bestGrid = allResults.reduce((best, curr) => {
    const currWinRate = (curr.hardAsP1Wins + curr.hardAsP2Wins) / curr.totalGames;
    const bestWinRate = (best.hardAsP1Wins + best.hardAsP2Wins) / best.totalGames;
    return currWinRate > bestWinRate ? curr : best;
  });

  const worstGrid = allResults.reduce((worst, curr) => {
    const currWinRate = (curr.hardAsP1Wins + curr.hardAsP2Wins) / curr.totalGames;
    const worstWinRate = (worst.hardAsP1Wins + worst.hardAsP2Wins) / worst.totalGames;
    return currWinRate < worstWinRate ? curr : worst;
  });

  console.log(`\n1. Best Hard AI performance: ${bestGrid.gridSize}x${bestGrid.gridSize} grid`);
  console.log(`   - Win rate: ${((bestGrid.hardAsP1Wins + bestGrid.hardAsP2Wins) / bestGrid.totalGames * 100).toFixed(1)}%`);

  console.log(`\n2. Most challenging for Hard AI: ${worstGrid.gridSize}x${worstGrid.gridSize} grid`);
  console.log(`   - Win rate: ${((worstGrid.hardAsP1Wins + worstGrid.hardAsP2Wins) / worstGrid.totalGames * 100).toFixed(1)}%`);

  const avgP1WinRate = allResults.reduce((sum, r) => sum + r.hardAsP1Wins, 0) / (overallGames / 2);
  const avgP2WinRate = allResults.reduce((sum, r) => sum + r.hardAsP2Wins, 0) / (overallGames / 2);

  console.log(`\n3. First-mover effect for Hard AI:`);
  console.log(`   - As P1: ${(avgP1WinRate * 100).toFixed(1)}% win rate`);
  console.log(`   - As P2: ${(avgP2WinRate * 100).toFixed(1)}% win rate`);
  console.log(`   - Difference: ${((avgP1WinRate - avgP2WinRate) * 100).toFixed(1)} percentage points`);

  console.log(`\n4. Conclusion:`);
  if (overallHardWinRate.winRate >= 0.75) {
    console.log(`   Hard AI DOMINATES Medium AI on large grids (${(overallHardWinRate.winRate * 100).toFixed(1)}% overall)`);
    console.log(`   Target of 75-80% achieved!`);
  } else if (overallHardWinRate.winRate >= 0.65) {
    console.log(`   Hard AI significantly outperforms Medium AI (${(overallHardWinRate.winRate * 100).toFixed(1)}% overall)`);
  } else if (overallHardWinRate.winRate > 0.5) {
    console.log(`   Hard AI has a moderate advantage (${(overallHardWinRate.winRate * 100).toFixed(1)}% overall)`);
  } else {
    console.log(`   Performance needs improvement (${(overallHardWinRate.winRate * 100).toFixed(1)}% overall)`);
  }

  console.log('\n' + '='.repeat(70));
  console.log('Experiment completed at:', new Date().toISOString());
  console.log('='.repeat(70) + '\n');
};

main();
