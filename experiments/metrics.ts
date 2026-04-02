import {
  GameResult,
  MoveMetrics,
  MatchupResult,
  TournamentResult,
  PerformanceProfile,
  GridSizeAnalysis,
  AIStrategy,
  StatisticalSummary,
  WinRateAnalysis,
  ChainAnalysis,
  DetailedGameAnalysis,
} from './types';
import { calculateStatisticalSummary, calculateWinRateAnalysis } from './statistics';

export const aggregateMoveMetrics = (games: GameResult[]): {
  avgDecisionTime: StatisticalSummary;
  avgNodesEvaluated: StatisticalSummary | null;
  avgBranchingFactor: StatisticalSummary;
  avgSearchDepth: StatisticalSummary | null;
  totalMoves: number;
} => {
  const decisionTimes: number[] = [];
  const nodesEvaluated: number[] = [];
  const branchingFactors: number[] = [];
  const searchDepths: number[] = [];
  let totalMoves = 0;

  for (const game of games) {
    if (!game.moveMetrics) continue;

    for (const metric of game.moveMetrics) {
      decisionTimes.push(metric.decisionTimeMs);
      if (metric.branchingFactor !== undefined) {
        branchingFactors.push(metric.branchingFactor);
      }
      if (metric.nodesEvaluated !== undefined) {
        nodesEvaluated.push(metric.nodesEvaluated);
      }
      if (metric.searchDepth !== undefined) {
        searchDepths.push(metric.searchDepth);
      }
      totalMoves++;
    }
  }

  return {
    avgDecisionTime: calculateStatisticalSummary(decisionTimes),
    avgNodesEvaluated: nodesEvaluated.length > 0 ? calculateStatisticalSummary(nodesEvaluated) : null,
    avgBranchingFactor: calculateStatisticalSummary(branchingFactors),
    avgSearchDepth: searchDepths.length > 0 ? calculateStatisticalSummary(searchDepths) : null,
    totalMoves,
  };
};

export const analyzeByGamePhase = (games: GameResult[]): {
  opening: MoveMetrics[];
  midgame: MoveMetrics[];
  endgame: MoveMetrics[];
} => {
  const opening: MoveMetrics[] = [];
  const midgame: MoveMetrics[] = [];
  const endgame: MoveMetrics[] = [];

  for (const game of games) {
    if (!game.moveMetrics) continue;

    const totalMoves = game.totalMoves;
    const openingEnd = Math.floor(totalMoves * 0.25);
    const midgameEnd = Math.floor(totalMoves * 0.75);

    for (const metric of game.moveMetrics) {
      if (metric.moveNumber <= openingEnd) {
        opening.push(metric);
      } else if (metric.moveNumber <= midgameEnd) {
        midgame.push(metric);
      } else {
        endgame.push(metric);
      }
    }
  }

  return { opening, midgame, endgame };
};

export const createPerformanceProfile = (
  strategyName: string,
  games: GameResult[],
  isPlayer1: boolean
): PerformanceProfile => {
  const relevantMetrics: MoveMetrics[] = [];

  for (const game of games) {
    if (!game.moveMetrics) continue;

    for (let i = 0; i < game.moveMetrics.length; i++) {
      const isPlayer1Move = i % 2 === 0;
      if (isPlayer1Move === isPlayer1) {
        relevantMetrics.push(game.moveMetrics[i]);
      }
    }
  }

  const decisionTimes = relevantMetrics.map(m => m.decisionTimeMs);
  const nodesEvaluated = relevantMetrics
    .filter(m => m.nodesEvaluated !== undefined)
    .map(m => m.nodesEvaluated!);
  const searchDepths = relevantMetrics
    .filter(m => m.searchDepth !== undefined)
    .map(m => m.searchDepth!);

  const phases = analyzeByGamePhase(games);

  const filterByPlayer = (metrics: MoveMetrics[]) =>
    metrics.filter((_, i) => (i % 2 === 0) === isPlayer1);

  const openingTimes = filterByPlayer(phases.opening).map(m => m.decisionTimeMs);
  const midgameTimes = filterByPlayer(phases.midgame).map(m => m.decisionTimeMs);
  const endgameTimes = filterByPlayer(phases.endgame).map(m => m.decisionTimeMs);

  return {
    strategyName,
    avgDecisionTimeMs: calculateStatisticalSummary(decisionTimes),
    avgNodesEvaluated: nodesEvaluated.length > 0 ? calculateStatisticalSummary(nodesEvaluated) : undefined,
    avgSearchDepth: searchDepths.length > 0 ? calculateStatisticalSummary(searchDepths) : undefined,
    timeByGamePhase: {
      opening: calculateStatisticalSummary(openingTimes),
      midgame: calculateStatisticalSummary(midgameTimes),
      endgame: calculateStatisticalSummary(endgameTimes),
    },
  };
};

export const analyzeGridSizeImpact = (
  tournament: TournamentResult
): GridSizeAnalysis[] => {
  const analyses: GridSizeAnalysis[] = [];

  for (const gridSize of tournament.gridSizes) {
    const relevantMatchups = tournament.matchups.filter(m => m.gridSize === gridSize);

    if (relevantMatchups.length === 0) continue;

    const allGames = relevantMatchups.flatMap(m => m.games);
    const totalGames = allGames.length;

    const avgGameLength = allGames.reduce((sum, g) => sum + g.totalMoves, 0) / totalGames;

    let totalDecisionTime = 0;
    let moveCount = 0;
    let totalBranchingFactor = 0;
    let branchingCount = 0;

    for (const game of allGames) {
      if (game.moveMetrics) {
        for (const metric of game.moveMetrics) {
          totalDecisionTime += metric.decisionTimeMs;
          moveCount++;
          if (metric.branchingFactor !== undefined) {
            totalBranchingFactor += metric.branchingFactor;
            branchingCount++;
          }
        }
      }
    }

    const totalPossibleLines = 2 * gridSize * (gridSize + 1);
    const stateSpaceEstimate = Math.pow(2, totalPossibleLines);

    const strategyPerformance = new Map<string, WinRateAnalysis>();

    for (const strategy of tournament.strategies) {
      let wins = 0;
      let games = 0;

      for (const matchup of relevantMatchups) {
        if (matchup.player1Strategy.name === strategy.name) {
          wins += matchup.player1Wins;
          games += matchup.totalGames;
        }
        if (matchup.player2Strategy.name === strategy.name) {
          wins += matchup.player2Wins;
          games += matchup.totalGames;
        }
      }

      strategyPerformance.set(strategy.name, calculateWinRateAnalysis(wins, games));
    }

    analyses.push({
      gridSize,
      totalGames,
      avgGameLength,
      avgDecisionTimeMs: moveCount > 0 ? totalDecisionTime / moveCount : 0,
      complexityMetrics: {
        totalPossibleLines,
        stateSpaceEstimate,
        avgBranchingFactor: branchingCount > 0 ? totalBranchingFactor / branchingCount : 0,
      },
      strategyPerformance,
    });
  }

  return analyses;
};

export const analyzeFirstMoverAdvantage = (
  matchups: MatchupResult[]
): {
  overallP1WinRate: WinRateAnalysis;
  byGridSize: Map<number, WinRateAnalysis>;
  byStrategy: Map<string, { asP1: WinRateAnalysis; asP2: WinRateAnalysis }>;
} => {
  let totalP1Wins = 0;
  let totalGames = 0;

  const byGridSize = new Map<number, { wins: number; games: number }>();
  const byStrategy = new Map<string, { p1Wins: number; p1Games: number; p2Wins: number; p2Games: number }>();

  for (const matchup of matchups) {
    totalP1Wins += matchup.player1Wins;
    totalGames += matchup.totalGames;

    const gridStats = byGridSize.get(matchup.gridSize) || { wins: 0, games: 0 };
    gridStats.wins += matchup.player1Wins;
    gridStats.games += matchup.totalGames;
    byGridSize.set(matchup.gridSize, gridStats);

    const p1Stats = byStrategy.get(matchup.player1Strategy.name) ||
      { p1Wins: 0, p1Games: 0, p2Wins: 0, p2Games: 0 };
    p1Stats.p1Wins += matchup.player1Wins;
    p1Stats.p1Games += matchup.totalGames;
    byStrategy.set(matchup.player1Strategy.name, p1Stats);

    const p2Stats = byStrategy.get(matchup.player2Strategy.name) ||
      { p1Wins: 0, p1Games: 0, p2Wins: 0, p2Games: 0 };
    p2Stats.p2Wins += matchup.player2Wins;
    p2Stats.p2Games += matchup.totalGames;
    byStrategy.set(matchup.player2Strategy.name, p2Stats);
  }

  const gridSizeAnalysis = new Map<number, WinRateAnalysis>();
  for (const [gridSize, stats] of byGridSize) {
    gridSizeAnalysis.set(gridSize, calculateWinRateAnalysis(stats.wins, stats.games));
  }

  const strategyAnalysis = new Map<string, { asP1: WinRateAnalysis; asP2: WinRateAnalysis }>();
  for (const [strategy, stats] of byStrategy) {
    strategyAnalysis.set(strategy, {
      asP1: calculateWinRateAnalysis(stats.p1Wins, stats.p1Games),
      asP2: calculateWinRateAnalysis(stats.p2Wins, stats.p2Games),
    });
  }

  return {
    overallP1WinRate: calculateWinRateAnalysis(totalP1Wins, totalGames),
    byGridSize: gridSizeAnalysis,
    byStrategy: strategyAnalysis,
  };
};

export const calculateDecisionTimeCorrelation = (games: GameResult[]): {
  correlation: number;
  interpretation: string;
} => {
  const dataPoints: { decisionTime: number; remainingMoves: number }[] = [];

  for (const game of games) {
    if (!game.moveMetrics) continue;

    for (const metric of game.moveMetrics) {
      dataPoints.push({
        decisionTime: metric.decisionTimeMs,
        remainingMoves: metric.availableMoves,
      });
    }
  }

  if (dataPoints.length < 2) {
    return { correlation: 0, interpretation: 'Insufficient data' };
  }

  const n = dataPoints.length;
  const sumX = dataPoints.reduce((sum, d) => sum + d.remainingMoves, 0);
  const sumY = dataPoints.reduce((sum, d) => sum + d.decisionTime, 0);
  const sumXY = dataPoints.reduce((sum, d) => sum + d.remainingMoves * d.decisionTime, 0);
  const sumX2 = dataPoints.reduce((sum, d) => sum + d.remainingMoves * d.remainingMoves, 0);
  const sumY2 = dataPoints.reduce((sum, d) => sum + d.decisionTime * d.decisionTime, 0);

  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

  const correlation = denominator !== 0 ? numerator / denominator : 0;

  let interpretation: string;
  const absCorr = Math.abs(correlation);
  if (absCorr >= 0.7) interpretation = 'Strong';
  else if (absCorr >= 0.4) interpretation = 'Moderate';
  else if (absCorr >= 0.2) interpretation = 'Weak';
  else interpretation = 'Negligible';

  interpretation += correlation >= 0 ? ' positive correlation' : ' negative correlation';

  return { correlation, interpretation };
};

export const formatPerformanceProfile = (profile: PerformanceProfile): string => {
  let output = `\nPerformance Profile: ${profile.strategyName}\n`;
  output += '-'.repeat(50) + '\n';

  output += `\nDecision Time (ms):\n`;
  output += `  Mean: ${profile.avgDecisionTimeMs.mean.toFixed(3)}\n`;
  output += `  Median: ${profile.avgDecisionTimeMs.median.toFixed(3)}\n`;
  output += `  Std Dev: ${profile.avgDecisionTimeMs.standardDeviation.toFixed(3)}\n`;
  output += `  Range: [${profile.avgDecisionTimeMs.min.toFixed(3)}, ${profile.avgDecisionTimeMs.max.toFixed(3)}]\n`;

  if (profile.avgNodesEvaluated) {
    output += `\nNodes Evaluated:\n`;
    output += `  Mean: ${profile.avgNodesEvaluated.mean.toFixed(1)}\n`;
    output += `  Std Dev: ${profile.avgNodesEvaluated.standardDeviation.toFixed(1)}\n`;
  }

  if (profile.avgSearchDepth) {
    output += `\nSearch Depth:\n`;
    output += `  Mean: ${profile.avgSearchDepth.mean.toFixed(2)}\n`;
  }

  output += `\nDecision Time by Game Phase (ms):\n`;
  output += `  Opening: ${profile.timeByGamePhase.opening.mean.toFixed(3)} (n=${profile.timeByGamePhase.opening.sampleSize})\n`;
  output += `  Midgame: ${profile.timeByGamePhase.midgame.mean.toFixed(3)} (n=${profile.timeByGamePhase.midgame.sampleSize})\n`;
  output += `  Endgame: ${profile.timeByGamePhase.endgame.mean.toFixed(3)} (n=${profile.timeByGamePhase.endgame.sampleSize})\n`;

  return output;
};

export const formatGridSizeAnalysis = (analysis: GridSizeAnalysis): string => {
  let output = `\nGrid Size ${analysis.gridSize}x${analysis.gridSize} Analysis\n`;
  output += '-'.repeat(50) + '\n';

  output += `Total Games: ${analysis.totalGames}\n`;
  output += `Avg Game Length: ${analysis.avgGameLength.toFixed(1)} moves\n`;
  output += `Avg Decision Time: ${analysis.avgDecisionTimeMs.toFixed(3)} ms\n`;

  output += `\nComplexity Metrics:\n`;
  output += `  Total Possible Lines: ${analysis.complexityMetrics.totalPossibleLines}\n`;
  output += `  State Space (approx): 2^${analysis.complexityMetrics.totalPossibleLines}\n`;
  output += `  Avg Branching Factor: ${analysis.complexityMetrics.avgBranchingFactor.toFixed(1)}\n`;

  output += `\nStrategy Performance (Win Rate):\n`;
  for (const [strategy, winRate] of analysis.strategyPerformance) {
    output += `  ${strategy}: ${(winRate.winRate * 100).toFixed(1)}% `;
    output += `[${(winRate.confidenceInterval95.lower * 100).toFixed(1)}%, `;
    output += `${(winRate.confidenceInterval95.upper * 100).toFixed(1)}%]\n`;
  }

  return output;
};
