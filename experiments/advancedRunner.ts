import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

import { runAllBatchTests } from './batchTests';
import { runAllEndgameTests } from './endgameTests';
import { ExperimentConfig, ExperimentResults, TournamentResult, StrategyComparison } from './types';
import { PRESET_CONFIGS, formatConfigSummary, validateConfig, estimateRuntime } from './config';
import { PREDEFINED_STRATEGIES } from './strategies';
import { runTournament, formatTournamentResults, compareStrategies, TournamentProgress } from './tournament';
import { analyzeGridSizeImpact, analyzeFirstMoverAdvantage, formatGridSizeAnalysis } from './metrics';
import { exportFullExperiment, generateLatexTable } from './export';
import { formatPValue, interpretSignificance } from './statistics';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const RESULTS_DIR = path.join(__dirname, 'output');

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

const createProgressBar = (current: number, total: number, width: number = 30): string => {
  const filled = Math.round((current / total) * width);
  const empty = width - filled;
  return '[' + '#'.repeat(filled) + '-'.repeat(empty) + ']';
};

const progressCallback = (progress: TournamentProgress): void => {
  const matchupProgress = createProgressBar(progress.currentMatchup, progress.totalMatchups);
  const gameProgress = createProgressBar(progress.currentGame, progress.gamesInMatchup, 15);

  process.stdout.write(
    `\r  Matchup ${progress.currentMatchup}/${progress.totalMatchups} ${matchupProgress} | ` +
    `Game ${progress.currentGame}/${progress.gamesInMatchup} ${gameProgress} | ` +
    `${progress.currentStrategy1} vs ${progress.currentStrategy2} (${progress.currentGridSize}x${progress.currentGridSize}) | ` +
    `Elapsed: ${formatTime(progress.elapsedMs)}    `
  );
};

export const runQuickExperiment = (): ExperimentResults => {
  printHeader('QUICK EXPERIMENT');

  const config = PRESET_CONFIGS.quick;
  console.log(formatConfigSummary(config));

  printSection('Running Legacy Batch Tests');
  const { batches, mirrorTests } = runAllBatchTests(10);

  printSection('Running Endgame Tests');
  const endgameTests = runAllEndgameTests();

  printSection('Running Quick Tournament');
  const tournament = runTournament(config, progressCallback);
  console.log('\n');
  console.log(formatTournamentResults(tournament));

  return createExperimentResults(config, batches, mirrorTests, endgameTests, tournament);
};

export const runStandardExperiment = (): ExperimentResults => {
  printHeader('STANDARD EXPERIMENT');

  const config = PRESET_CONFIGS.standard;
  console.log(formatConfigSummary(config));

  const validation = validateConfig(config);
  if (!validation.valid) {
    console.error('Configuration errors:', validation.errors);
    throw new Error('Invalid configuration');
  }

  printSection('Running Legacy Batch Tests');
  const { batches, mirrorTests } = runAllBatchTests(20);

  printSection('Running Endgame Tests');
  const endgameTests = runAllEndgameTests();

  printSection('Running Tournament');
  const tournament = runTournament(config, progressCallback);
  console.log('\n');
  console.log(formatTournamentResults(tournament));

  printSection('Strategy Comparisons');
  const comparisons = generateAllComparisons(tournament);
  printComparisons(comparisons);

  printSection('Grid Size Analysis');
  const gridAnalyses = analyzeGridSizeImpact(tournament);
  for (const analysis of gridAnalyses) {
    console.log(formatGridSizeAnalysis(analysis));
  }

  printSection('First Mover Advantage Analysis');
  const fmaAnalysis = analyzeFirstMoverAdvantage(tournament.matchups);
  console.log(`\nOverall P1 Win Rate: ${(fmaAnalysis.overallP1WinRate.winRate * 100).toFixed(1)}%`);
  console.log(`95% CI: [${(fmaAnalysis.overallP1WinRate.confidenceInterval95.lower * 100).toFixed(1)}%, ${(fmaAnalysis.overallP1WinRate.confidenceInterval95.upper * 100).toFixed(1)}%]`);

  return createExperimentResults(config, batches, mirrorTests, endgameTests, tournament, comparisons, gridAnalyses);
};

export const runDissertationExperiment = (): ExperimentResults => {
  printHeader('DISSERTATION-LEVEL EXPERIMENT');
  console.log('This is a comprehensive experiment designed for academic research.');
  console.log('It will take a significant amount of time to complete.\n');

  const config = PRESET_CONFIGS.dissertation;
  console.log(formatConfigSummary(config));

  const runtime = estimateRuntime(config);
  console.log(`\nEstimated runtime: ~${runtime.estimatedMinutes} minutes`);
  console.log(`Total games to simulate: ${runtime.totalGames}\n`);

  printSection('Running Legacy Batch Tests (Extended)');
  const { batches, mirrorTests } = runAllBatchTests(50);

  printSection('Running Endgame Tests');
  const endgameTests = runAllEndgameTests();

  printSection('Running Full Tournament');
  const startTime = Date.now();
  const tournament = runTournament(config, progressCallback);
  const totalTime = Date.now() - startTime;
  console.log('\n');
  console.log(`\nTournament completed in ${formatTime(totalTime)}`);
  console.log(formatTournamentResults(tournament));

  printSection('Statistical Comparisons');
  const comparisons = generateAllComparisons(tournament);
  printComparisons(comparisons);

  printSection('Grid Size Impact Analysis');
  const gridAnalyses = analyzeGridSizeImpact(tournament);
  for (const analysis of gridAnalyses) {
    console.log(formatGridSizeAnalysis(analysis));
  }

  printSection('First Mover Advantage Analysis');
  const fmaAnalysis = analyzeFirstMoverAdvantage(tournament.matchups);
  printFirstMoverAnalysis(fmaAnalysis, tournament);

  printSection('Exporting Results');
  const exportResult = exportFullExperiment(tournament, config, {
    outputDir: RESULTS_DIR,
    experimentId: config.experimentId,
    includeRawGames: true,
    includeMetrics: true,
    format: 'both',
  });
  console.log(exportResult.summary);

  printSection('LaTeX Table for Rankings');
  console.log(generateLatexTable(tournament.rankings));

  return createExperimentResults(config, batches, mirrorTests, endgameTests, tournament, comparisons, gridAnalyses);
};

export const runCustomExperiment = (config: ExperimentConfig): ExperimentResults => {
  printHeader(`CUSTOM EXPERIMENT: ${config.name}`);
  console.log(formatConfigSummary(config));

  const validation = validateConfig(config);
  if (!validation.valid) {
    console.error('Configuration errors:', validation.errors);
    throw new Error('Invalid configuration');
  }

  printSection('Running Tournament');
  const tournament = runTournament(config, progressCallback);
  console.log('\n');
  console.log(formatTournamentResults(tournament));

  const comparisons = generateAllComparisons(tournament);
  const gridAnalyses = analyzeGridSizeImpact(tournament);

  if (config.gamesPerMatchup >= 50) {
    printSection('Exporting Results');
    const exportResult = exportFullExperiment(tournament, config, {
      outputDir: RESULTS_DIR,
      experimentId: config.experimentId,
      includeRawGames: config.enableMoveTracking,
      includeMetrics: config.enableDetailedMetrics,
      format: 'both',
    });
    console.log(exportResult.summary);
  }

  return createExperimentResults(config, [], [], [], tournament, comparisons, gridAnalyses);
};

const generateAllComparisons = (tournament: TournamentResult): StrategyComparison[] => {
  const comparisons: StrategyComparison[] = [];
  const strategies = tournament.strategies;

  for (let i = 0; i < strategies.length; i++) {
    for (let j = i + 1; j < strategies.length; j++) {
      comparisons.push(compareStrategies(strategies[i], strategies[j], tournament.matchups));
    }
  }

  return comparisons;
};

const printComparisons = (comparisons: StrategyComparison[]): void => {
  console.log('\nPairwise Strategy Comparisons (Hypothesis Tests):\n');

  for (const comp of comparisons) {
    console.log(`${comp.strategy1.name} vs ${comp.strategy2.name}:`);
    console.log(`  ${comp.strategy1.name} Win Rate: ${(comp.strategy1WinRate.winRate * 100).toFixed(1)}%`);
    console.log(`  ${comp.strategy2.name} Win Rate: ${(comp.strategy2WinRate.winRate * 100).toFixed(1)}%`);
    console.log(`  ${formatPValue(comp.hypothesisTest.pValue)} (${interpretSignificance(comp.hypothesisTest.pValue)})`);
    console.log(`  Effect Size: ${comp.hypothesisTest.effectSize?.toFixed(3)} (${comp.hypothesisTest.effectSizeInterpretation})`);
    console.log(`  Dominance: ${comp.dominance}`);
    console.log('');
  }
};

const printFirstMoverAnalysis = (
  analysis: ReturnType<typeof analyzeFirstMoverAdvantage>,
  tournament: TournamentResult
): void => {
  console.log(`\nOverall First Mover (P1) Win Rate: ${(analysis.overallP1WinRate.winRate * 100).toFixed(1)}%`);
  console.log(`95% CI: [${(analysis.overallP1WinRate.confidenceInterval95.lower * 100).toFixed(1)}%, ${(analysis.overallP1WinRate.confidenceInterval95.upper * 100).toFixed(1)}%]`);

  console.log('\nBy Grid Size:');
  for (const [gridSize, winRate] of analysis.byGridSize) {
    console.log(`  ${gridSize}x${gridSize}: P1 Win Rate = ${(winRate.winRate * 100).toFixed(1)}% [${(winRate.confidenceInterval95.lower * 100).toFixed(1)}%, ${(winRate.confidenceInterval95.upper * 100).toFixed(1)}%]`);
  }

  console.log('\nBy Strategy (Performance as P1 vs P2):');
  for (const [strategy, rates] of analysis.byStrategy) {
    console.log(`  ${strategy}:`);
    console.log(`    As P1: ${(rates.asP1.winRate * 100).toFixed(1)}%`);
    console.log(`    As P2: ${(rates.asP2.winRate * 100).toFixed(1)}%`);
    console.log(`    Difference: ${((rates.asP1.winRate - rates.asP2.winRate) * 100).toFixed(1)} percentage points`);
  }
};

const createExperimentResults = (
  config: ExperimentConfig,
  batches: ExperimentResults['batches'],
  mirrorTests: ExperimentResults['mirrorTests'],
  endgameTests: ExperimentResults['endgameTests'],
  tournament?: TournamentResult,
  comparisons?: StrategyComparison[],
  gridAnalyses?: ReturnType<typeof analyzeGridSizeImpact>
): ExperimentResults => {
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

  const totalBatchGames = batches.reduce((sum, b) => sum + b.totalGames, 0);
  const tournamentGames = tournament?.matchups.reduce((sum, m) => sum + m.totalGames, 0) || 0;
  const endgameTestsPassed = endgameTests.filter(t => t.passed).length;

  return {
    timestamp: new Date().toISOString(),
    config,
    batches,
    mirrorTests,
    endgameTests,
    tournament,
    strategyComparisons: comparisons,
    gridSizeAnalyses: gridAnalyses,
    summary: {
      totalGamesRun: totalBatchGames + tournamentGames,
      hardAIWinRateAsPlayer1: hardGamesAsP1 > 0 ? hardWinsAsP1 / hardGamesAsP1 : 0,
      hardAIWinRateAsPlayer2: hardGamesAsP2 > 0 ? hardWinsAsP2 / hardGamesAsP2 : 0,
      overallHardAIWinRate: (hardGamesAsP1 + hardGamesAsP2) > 0
        ? (hardWinsAsP1 + hardWinsAsP2) / (hardGamesAsP1 + hardGamesAsP2)
        : 0,
      endgameTestsPassed,
      endgameTestsTotal: endgameTests.length,
    },
  };
};

const saveResults = (results: ExperimentResults, filename: string): void => {
  if (!fs.existsSync(RESULTS_DIR)) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
  }

  const resultsPath = path.join(RESULTS_DIR, filename);

  const serializable = {
    ...results,
    gridSizeAnalyses: results.gridSizeAnalyses?.map(a => ({
      ...a,
      strategyPerformance: Object.fromEntries(a.strategyPerformance),
    })),
  };

  fs.writeFileSync(resultsPath, JSON.stringify(serializable, null, 2));
  console.log(`\nResults saved to: ${resultsPath}`);
};

const printUsage = (): void => {
  console.log(`
Dots and Boxes AI Experiment Framework
======================================

Usage: npm run experiment [mode]

Available modes:
  quick         - Fast test run (~2 minutes)
  standard      - Standard experiment (~15-30 minutes)
  dissertation  - Full academic experiment (~2-4 hours)
  help          - Show this help message

Examples:
  npm run experiment quick
  npm run experiment standard
  npm run experiment dissertation

Output:
  Results are saved to experiments/output/
  Includes JSON data, CSV files, and analysis summaries
`);
};

const main = (): void => {
  const args = process.argv.slice(2);
  const mode = args[0] || 'standard';

  printHeader('DOTS AND BOXES AI EXPERIMENT FRAMEWORK');
  console.log(`Mode: ${mode}`);
  console.log(`Started at: ${new Date().toISOString()}`);

  let results: ExperimentResults;

  switch (mode.toLowerCase()) {
    case 'quick':
      results = runQuickExperiment();
      saveResults(results, `quick_${Date.now()}.json`);
      break;

    case 'standard':
      results = runStandardExperiment();
      saveResults(results, `standard_${Date.now()}.json`);
      break;

    case 'dissertation':
    case 'full':
      results = runDissertationExperiment();
      saveResults(results, `dissertation_${Date.now()}.json`);
      break;

    case 'help':
    case '--help':
    case '-h':
      printUsage();
      return;

    default:
      console.error(`Unknown mode: ${mode}`);
      printUsage();
      process.exit(1);
  }

  printHeader('EXPERIMENT COMPLETE');
  console.log(`Total games run: ${results.summary.totalGamesRun}`);
  console.log(`Endgame tests passed: ${results.summary.endgameTestsPassed}/${results.summary.endgameTestsTotal}`);
  console.log(`Hard AI overall win rate: ${(results.summary.overallHardAIWinRate * 100).toFixed(1)}%`);
  console.log(`\nCompleted at: ${new Date().toISOString()}`);
};

main();
