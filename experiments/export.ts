import * as fs from 'fs';
import * as path from 'path';
import {
  TournamentResult,
  ExperimentConfig,
  MatchupResult,
  GameResult,
  StrategyRanking,
  GridSizeAnalysis,
  StrategyComparison,
  ExperimentResults,
} from './types';
import { analyzeGridSizeImpact, analyzeFirstMoverAdvantage } from './metrics';

export interface ExportOptions {
  outputDir: string;
  experimentId: string;
  includeRawGames?: boolean;
  includeMetrics?: boolean;
  format?: 'json' | 'csv' | 'both';
}

export const ensureDirectory = (dirPath: string): void => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

export const exportTournamentToJSON = (
  tournament: TournamentResult,
  config: ExperimentConfig,
  outputPath: string,
  includeRawGames: boolean = false
): void => {
  const exportData: Record<string, unknown> = {
    metadata: {
      experimentId: config.experimentId,
      name: config.name,
      description: config.description,
      timestamp: tournament.timestamp,
      randomSeed: config.randomSeed,
    },
    config: {
      strategies: config.strategies.map(s => ({
        name: s.name,
        type: s.type,
        description: s.description,
        parameters: s.parameters,
      })),
      gridSizes: config.gridSizes,
      gamesPerMatchup: config.gamesPerMatchup,
      enableDetailedMetrics: config.enableDetailedMetrics,
      enableMoveTracking: config.enableMoveTracking,
    },
    rankings: tournament.rankings.map(r => ({
      rank: r.rank,
      strategy: r.strategy.name,
      strategyType: r.strategy.type,
      totalWins: r.totalWins,
      totalLosses: r.totalLosses,
      totalDraws: r.totalDraws,
      totalGames: r.totalGames,
      winRate: r.overallWinRate,
      avgScoreDifferential: r.avgScoreDifferential,
      eloRating: r.eloRating,
    })),
    crossTable: tournament.crossTable.map((row, i) => ({
      strategy: tournament.strategies[i].name,
      opponents: Object.fromEntries(
        row.map((cell, j) => [
          tournament.strategies[j].name,
          cell.player1WinRate >= 0 ? cell.player1WinRate : null,
        ])
      ),
    })),
    matchupSummaries: tournament.matchups.map(m => ({
      player1: m.player1Strategy.name,
      player2: m.player2Strategy.name,
      gridSize: m.gridSize,
      totalGames: m.totalGames,
      player1Wins: m.player1Wins,
      player2Wins: m.player2Wins,
      draws: m.draws,
      player1WinRate: m.player1WinRate.winRate,
      player1WinRateCI: m.player1WinRate.confidenceInterval95,
      avgScoreDiff: m.scoreDifferentialStats.mean,
      avgGameLength: m.avgGameLengthMoves,
    })),
  };

  if (includeRawGames) {
    exportData.rawGames = tournament.matchups.flatMap(m =>
      m.games.map(g => ({
        matchup: `${m.player1Strategy.name}_vs_${m.player2Strategy.name}`,
        gridSize: m.gridSize,
        ...g,
      }))
    );
  }

  fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));
};

export const exportRankingsToCSV = (
  rankings: StrategyRanking[],
  outputPath: string
): void => {
  const headers = [
    'Rank',
    'Strategy',
    'Type',
    'Total Wins',
    'Total Losses',
    'Total Draws',
    'Total Games',
    'Win Rate',
    'Win Rate %',
    'Avg Score Differential',
    'Elo Rating',
  ];

  const rows = rankings.map(r => [
    r.rank,
    r.strategy.name,
    r.strategy.type,
    r.totalWins,
    r.totalLosses,
    r.totalDraws,
    r.totalGames,
    r.overallWinRate.toFixed(4),
    (r.overallWinRate * 100).toFixed(2),
    r.avgScoreDifferential.toFixed(4),
    r.eloRating ? Math.round(r.eloRating) : 'N/A',
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  fs.writeFileSync(outputPath, csv);
};

export const exportMatchupsToCSV = (
  matchups: MatchupResult[],
  outputPath: string
): void => {
  const headers = [
    'Player 1',
    'Player 2',
    'Grid Size',
    'Total Games',
    'P1 Wins',
    'P2 Wins',
    'Draws',
    'P1 Win Rate',
    'P1 Win Rate CI Lower',
    'P1 Win Rate CI Upper',
    'P1 Avg Score',
    'P1 Score SD',
    'P2 Avg Score',
    'P2 Score SD',
    'Avg Score Diff',
    'Score Diff SD',
    'Avg Game Length',
    'Avg Game Time (ms)',
  ];

  const rows = matchups.map(m => [
    m.player1Strategy.name,
    m.player2Strategy.name,
    m.gridSize,
    m.totalGames,
    m.player1Wins,
    m.player2Wins,
    m.draws,
    m.player1WinRate.winRate.toFixed(4),
    m.player1WinRate.confidenceInterval95.lower.toFixed(4),
    m.player1WinRate.confidenceInterval95.upper.toFixed(4),
    m.player1ScoreStats.mean.toFixed(4),
    m.player1ScoreStats.standardDeviation.toFixed(4),
    m.player2ScoreStats.mean.toFixed(4),
    m.player2ScoreStats.standardDeviation.toFixed(4),
    m.scoreDifferentialStats.mean.toFixed(4),
    m.scoreDifferentialStats.standardDeviation.toFixed(4),
    m.avgGameLengthMoves.toFixed(2),
    m.avgGameTimeMs?.toFixed(2) || 'N/A',
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  fs.writeFileSync(outputPath, csv);
};

export const exportGamesToCSV = (
  matchups: MatchupResult[],
  outputPath: string
): void => {
  const headers = [
    'Game ID',
    'Player 1',
    'Player 2',
    'Grid Size',
    'P1 Score',
    'P2 Score',
    'Winner',
    'Total Moves',
    'Game Time (ms)',
  ];

  const rows: (string | number)[][] = [];

  for (const matchup of matchups) {
    for (const game of matchup.games) {
      rows.push([
        `${matchup.player1Strategy.name}_vs_${matchup.player2Strategy.name}_${matchup.gridSize}_${game.gameId}`,
        matchup.player1Strategy.name,
        matchup.player2Strategy.name,
        matchup.gridSize,
        game.player1Score,
        game.player2Score,
        game.winner,
        game.totalMoves,
        game.gameTimeMs?.toFixed(2) || 'N/A',
      ]);
    }
  }

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  fs.writeFileSync(outputPath, csv);
};

export const exportCrossTableToCSV = (
  tournament: TournamentResult,
  outputPath: string
): void => {
  const strategyNames = tournament.strategies.map(s => s.name);
  const headers = ['Strategy', ...strategyNames];

  const rows = tournament.crossTable.map((row, i) => {
    const values = row.map(cell =>
      cell.player1WinRate >= 0 ? (cell.player1WinRate * 100).toFixed(1) + '%' : '-'
    );
    return [strategyNames[i], ...values];
  });

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  fs.writeFileSync(outputPath, csv);
};

export const exportGridSizeAnalysisToCSV = (
  analyses: GridSizeAnalysis[],
  outputPath: string
): void => {
  const headers = [
    'Grid Size',
    'Total Games',
    'Avg Game Length',
    'Avg Decision Time (ms)',
    'Total Possible Lines',
    'State Space Estimate (log2)',
    'Avg Branching Factor',
  ];

  const rows = analyses.map(a => [
    a.gridSize,
    a.totalGames,
    a.avgGameLength.toFixed(2),
    a.avgDecisionTimeMs.toFixed(4),
    a.complexityMetrics.totalPossibleLines,
    a.complexityMetrics.totalPossibleLines,
    a.complexityMetrics.avgBranchingFactor.toFixed(2),
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  fs.writeFileSync(outputPath, csv);
};

export const exportStrategyComparisonsToCSV = (
  comparisons: StrategyComparison[],
  outputPath: string
): void => {
  const headers = [
    'Strategy 1',
    'Strategy 2',
    'Grid Size',
    'S1 Win Rate',
    'S1 CI Lower',
    'S1 CI Upper',
    'S2 Win Rate',
    'S2 CI Lower',
    'S2 CI Upper',
    'Test Type',
    'Test Statistic',
    'P-Value',
    'Significant',
    'Effect Size',
    'Effect Interpretation',
    'Dominance',
  ];

  const rows = comparisons.map(c => [
    c.strategy1.name,
    c.strategy2.name,
    c.gridSize || 'All',
    c.strategy1WinRate.winRate.toFixed(4),
    c.strategy1WinRate.confidenceInterval95.lower.toFixed(4),
    c.strategy1WinRate.confidenceInterval95.upper.toFixed(4),
    c.strategy2WinRate.winRate.toFixed(4),
    c.strategy2WinRate.confidenceInterval95.lower.toFixed(4),
    c.strategy2WinRate.confidenceInterval95.upper.toFixed(4),
    c.hypothesisTest.testType,
    c.hypothesisTest.testStatistic.toFixed(4),
    c.hypothesisTest.pValue.toFixed(6),
    c.hypothesisTest.rejectNull ? 'Yes' : 'No',
    c.hypothesisTest.effectSize?.toFixed(4) || 'N/A',
    c.hypothesisTest.effectSizeInterpretation || 'N/A',
    c.dominance,
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  fs.writeFileSync(outputPath, csv);
};

export const exportMoveMetricsToCSV = (
  matchups: MatchupResult[],
  outputPath: string
): void => {
  const headers = [
    'Game ID',
    'Player 1',
    'Player 2',
    'Grid Size',
    'Move Number',
    'Decision Time (ms)',
    'Nodes Evaluated',
    'Search Depth',
    'Branching Factor',
    'Available Moves',
    'Scoring Moves Available',
    'Safe Moves Available',
  ];

  const rows: (string | number)[][] = [];

  for (const matchup of matchups) {
    for (const game of matchup.games) {
      if (!game.moveMetrics) continue;

      for (const metric of game.moveMetrics) {
        rows.push([
          `${matchup.player1Strategy.name}_vs_${matchup.player2Strategy.name}_${matchup.gridSize}_${game.gameId}`,
          matchup.player1Strategy.name,
          matchup.player2Strategy.name,
          matchup.gridSize,
          metric.moveNumber,
          metric.decisionTimeMs.toFixed(4),
          metric.nodesEvaluated ?? 'N/A',
          metric.searchDepth ?? 'N/A',
          metric.branchingFactor ?? 'N/A',
          metric.availableMoves,
          metric.scoringMovesAvailable,
          metric.safeMovesAvailable,
        ]);
      }
    }
  }

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  fs.writeFileSync(outputPath, csv);
};

export const exportFullExperiment = (
  tournament: TournamentResult,
  config: ExperimentConfig,
  options: ExportOptions
): { files: string[]; summary: string } => {
  const { outputDir, experimentId, includeRawGames = true, includeMetrics = true, format = 'both' } = options;

  ensureDirectory(outputDir);

  const exportedFiles: string[] = [];

  if (format === 'json' || format === 'both') {
    const jsonPath = path.join(outputDir, `${experimentId}_full.json`);
    exportTournamentToJSON(tournament, config, jsonPath, includeRawGames);
    exportedFiles.push(jsonPath);
  }

  if (format === 'csv' || format === 'both') {
    const rankingsPath = path.join(outputDir, `${experimentId}_rankings.csv`);
    exportRankingsToCSV(tournament.rankings, rankingsPath);
    exportedFiles.push(rankingsPath);

    const matchupsPath = path.join(outputDir, `${experimentId}_matchups.csv`);
    exportMatchupsToCSV(tournament.matchups, matchupsPath);
    exportedFiles.push(matchupsPath);

    const crossTablePath = path.join(outputDir, `${experimentId}_crosstable.csv`);
    exportCrossTableToCSV(tournament, crossTablePath);
    exportedFiles.push(crossTablePath);

    if (includeRawGames) {
      const gamesPath = path.join(outputDir, `${experimentId}_games.csv`);
      exportGamesToCSV(tournament.matchups, gamesPath);
      exportedFiles.push(gamesPath);
    }

    if (includeMetrics) {
      const hasMetrics = tournament.matchups.some(m =>
        m.games.some(g => g.moveMetrics && g.moveMetrics.length > 0)
      );

      if (hasMetrics) {
        const metricsPath = path.join(outputDir, `${experimentId}_move_metrics.csv`);
        exportMoveMetricsToCSV(tournament.matchups, metricsPath);
        exportedFiles.push(metricsPath);
      }

      const gridAnalyses = analyzeGridSizeImpact(tournament);
      if (gridAnalyses.length > 0) {
        const gridPath = path.join(outputDir, `${experimentId}_grid_analysis.csv`);
        exportGridSizeAnalysisToCSV(gridAnalyses, gridPath);
        exportedFiles.push(gridPath);
      }
    }
  }

  const summary = `
Experiment Export Complete
==========================
Experiment ID: ${experimentId}
Output Directory: ${outputDir}
Files Exported: ${exportedFiles.length}

Exported Files:
${exportedFiles.map(f => `  - ${path.basename(f)}`).join('\n')}

Data Summary:
  - Strategies: ${tournament.strategies.length}
  - Grid Sizes: ${tournament.gridSizes.join(', ')}
  - Total Matchups: ${tournament.matchups.length}
  - Total Games: ${tournament.matchups.reduce((sum, m) => sum + m.totalGames, 0)}
  - Games per Matchup: ${config.gamesPerMatchup}
`.trim();

  const summaryPath = path.join(outputDir, `${experimentId}_summary.txt`);
  fs.writeFileSync(summaryPath, summary);
  exportedFiles.push(summaryPath);

  return { files: exportedFiles, summary };
};

export const generateLatexTable = (rankings: StrategyRanking[]): string => {
  let latex = '\\begin{table}[h]\n';
  latex += '\\centering\n';
  latex += '\\caption{AI Strategy Tournament Rankings}\n';
  latex += '\\label{tab:rankings}\n';
  latex += '\\begin{tabular}{|c|l|c|c|c|c|c|}\n';
  latex += '\\hline\n';
  latex += 'Rank & Strategy & Wins & Losses & Win Rate & Score Diff & Elo \\\\\n';
  latex += '\\hline\n';

  for (const r of rankings) {
    latex += `${r.rank} & ${r.strategy.name} & ${r.totalWins} & ${r.totalLosses} & `;
    latex += `${(r.overallWinRate * 100).toFixed(1)}\\% & `;
    latex += `${r.avgScoreDifferential >= 0 ? '+' : ''}${r.avgScoreDifferential.toFixed(2)} & `;
    latex += `${r.eloRating ? Math.round(r.eloRating) : 'N/A'} \\\\\n`;
  }

  latex += '\\hline\n';
  latex += '\\end{tabular}\n';
  latex += '\\end{table}\n';

  return latex;
};
