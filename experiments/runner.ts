import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { runAllBatchTests } from './batchTests';
import { runAllEndgameTests } from './endgameTests';
import { ExperimentResults } from './types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RESULTS_PATH = path.join(__dirname, 'results.json');

const runAllExperiments = (): ExperimentResults => {
  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║           DOTS AND BOXES AI EXPERIMENT SUITE               ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log(`\nStarted at: ${new Date().toISOString()}\n`);

  const { batches, mirrorTests } = runAllBatchTests(20);

  const endgameTests = runAllEndgameTests();

  let hardWinsAsP1 = 0;
  let hardGamesAsP1 = 0;
  let hardWinsAsP2 = 0;
  let hardGamesAsP2 = 0;

  for (const batch of batches) {
    if (batch.player1AI === 'hard') {
      hardWinsAsP1 += batch.player1Wins;
      hardGamesAsP1 += batch.totalGames;
    }
    if (batch.player2AI === 'hard') {
      hardWinsAsP2 += batch.player2Wins;
      hardGamesAsP2 += batch.totalGames;
    }
  }

  const totalGames = batches.reduce((sum, b) => sum + b.totalGames, 0);
  const endgameTestsPassed = endgameTests.filter(t => t.passed).length;

  const results: ExperimentResults = {
    timestamp: new Date().toISOString(),
    batches,
    mirrorTests,
    endgameTests,
    summary: {
      totalGamesRun: totalGames,
      hardAIWinRateAsPlayer1: hardGamesAsP1 > 0 ? hardWinsAsP1 / hardGamesAsP1 : 0,
      hardAIWinRateAsPlayer2: hardGamesAsP2 > 0 ? hardWinsAsP2 / hardGamesAsP2 : 0,
      overallHardAIWinRate: (hardWinsAsP1 + hardWinsAsP2) / (hardGamesAsP1 + hardGamesAsP2),
      endgameTestsPassed,
      endgameTestsTotal: endgameTests.length,
    },
  };

  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║                    FINAL SUMMARY                           ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log(`\nTotal games simulated: ${totalGames}`);
  console.log(`\nHard AI Performance:`);
  console.log(`  Win rate as Player 1: ${(results.summary.hardAIWinRateAsPlayer1 * 100).toFixed(1)}%`);
  console.log(`  Win rate as Player 2: ${(results.summary.hardAIWinRateAsPlayer2 * 100).toFixed(1)}%`);
  console.log(`  Overall win rate vs Medium: ${(results.summary.overallHardAIWinRate * 100).toFixed(1)}%`);
  console.log(`\nEndgame Tests: ${endgameTestsPassed}/${endgameTests.length} passed`);

  if (mirrorTests.length > 0) {
    console.log(`\nMirror Consistency by grid size:`);
    for (const test of mirrorTests) {
      console.log(`  ${test.testName}: ${(test.consistencyScore * 100).toFixed(1)}%`);
    }
  }

  return results;
};

const saveResults = (results: ExperimentResults): void => {
  try {
    fs.writeFileSync(RESULTS_PATH, JSON.stringify(results, null, 2));
    console.log(`\nResults saved to: ${RESULTS_PATH}`);
  } catch (error) {
    console.error('Failed to save results:', error);
  }
};

const main = (): void => {
  const results = runAllExperiments();
  saveResults(results);

  console.log('\n' + '='.repeat(60));
  console.log('Experiment suite completed.');
  console.log('='.repeat(60) + '\n');
};

main();
