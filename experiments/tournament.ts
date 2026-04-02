import { GameState, initializeGame, makeMove } from '../src/utils/gameLogic';
import { getStrategyMove, getStrategyByType } from './strategies';
import {
  AIStrategy,
  GameResult,
  MatchupResult,
  TournamentResult,
  StrategyRanking,
  CrossTableEntry,
  ExperimentConfig,
  MoveMetrics,
  StrategyComparison,
  HypothesisTest,
} from './types';
import {
  calculateStatisticalSummary,
  calculateWinRateAnalysis,
  twoProportionZTest,
  calculateEloRatings,
} from './statistics';
import { generateExperimentId } from './config';

export interface TournamentProgress {
  currentMatchup: number;
  totalMatchups: number;
  currentGame: number;
  gamesInMatchup: number;
  currentStrategy1: string;
  currentStrategy2: string;
  currentGridSize: number;
  elapsedMs: number;
}

export type ProgressCallback = (progress: TournamentProgress) => void;

export const simulateGameWithMetrics = (
  player1Strategy: AIStrategy,
  player2Strategy: AIStrategy,
  gridSize: number,
  gameId: number,
  enableMetrics: boolean = true
): GameResult => {
  let state = initializeGame(gridSize);
  let totalMoves = 0;
  const maxMoves = 1000;
  const moveMetrics: MoveMetrics[] = [];
  const gameStartTime = performance.now();

  while (!state.gameOver && totalMoves < maxMoves) {
    const currentStrategy = state.currentPlayer === 1 ? player1Strategy : player2Strategy;
    const result = getStrategyMove(state, currentStrategy, totalMoves + 1);

    if (!result.move) break;

    if (enableMetrics && result.metrics) {
      moveMetrics.push(result.metrics as MoveMetrics);
    }

    state = makeMove(state, result.move);
    totalMoves++;
  }

  const gameEndTime = performance.now();

  return {
    gameId,
    player1AI: player1Strategy.type,
    player2AI: player2Strategy.type,
    player1Score: state.player1Score,
    player2Score: state.player2Score,
    winner: state.winner,
    totalMoves,
    gameTimeMs: gameEndTime - gameStartTime,
    moveMetrics: enableMetrics ? moveMetrics : undefined,
    player1Parameters: player1Strategy.parameters,
    player2Parameters: player2Strategy.parameters,
  };
};

export const runMatchup = (
  player1Strategy: AIStrategy,
  player2Strategy: AIStrategy,
  gridSize: number,
  numGames: number,
  enableMetrics: boolean = true,
  onGameComplete?: (gameNum: number, result: GameResult) => void
): MatchupResult => {
  const games: GameResult[] = [];
  let player1Wins = 0;
  let player2Wins = 0;
  let draws = 0;
  const player1Scores: number[] = [];
  const player2Scores: number[] = [];
  const scoreDiffs: number[] = [];
  let totalGameTime = 0;

  for (let i = 0; i < numGames; i++) {
    const result = simulateGameWithMetrics(
      player1Strategy,
      player2Strategy,
      gridSize,
      i + 1,
      enableMetrics
    );

    games.push(result);

    if (result.winner === 1) player1Wins++;
    else if (result.winner === 2) player2Wins++;
    else draws++;

    player1Scores.push(result.player1Score);
    player2Scores.push(result.player2Score);
    scoreDiffs.push(result.player1Score - result.player2Score);
    totalGameTime += result.gameTimeMs || 0;

    if (onGameComplete) {
      onGameComplete(i + 1, result);
    }
  }

  return {
    player1Strategy,
    player2Strategy,
    gridSize,
    totalGames: numGames,
    player1Wins,
    player2Wins,
    draws,
    player1WinRate: calculateWinRateAnalysis(player1Wins, numGames),
    player2WinRate: calculateWinRateAnalysis(player2Wins, numGames),
    player1ScoreStats: calculateStatisticalSummary(player1Scores),
    player2ScoreStats: calculateStatisticalSummary(player2Scores),
    scoreDifferentialStats: calculateStatisticalSummary(scoreDiffs),
    avgGameLengthMoves: games.reduce((sum, g) => sum + g.totalMoves, 0) / numGames,
    avgGameTimeMs: totalGameTime / numGames,
    games,
  };
};

export const runTournament = (
  config: ExperimentConfig,
  progressCallback?: ProgressCallback
): TournamentResult => {
  const startTime = performance.now();
  const matchups: MatchupResult[] = [];
  const strategies = config.strategies;
  const gridSizes = config.gridSizes;

  const totalMatchups = strategies.length * (strategies.length - 1) * gridSizes.length;
  let currentMatchup = 0;

  for (const gridSize of gridSizes) {
    for (let i = 0; i < strategies.length; i++) {
      for (let j = 0; j < strategies.length; j++) {
        if (i === j) continue;

        currentMatchup++;

        if (progressCallback) {
          progressCallback({
            currentMatchup,
            totalMatchups,
            currentGame: 0,
            gamesInMatchup: config.gamesPerMatchup,
            currentStrategy1: strategies[i].name,
            currentStrategy2: strategies[j].name,
            currentGridSize: gridSize,
            elapsedMs: performance.now() - startTime,
          });
        }

        const matchupResult = runMatchup(
          strategies[i],
          strategies[j],
          gridSize,
          config.gamesPerMatchup,
          config.enableDetailedMetrics,
          progressCallback ? (gameNum) => {
            progressCallback({
              currentMatchup,
              totalMatchups,
              currentGame: gameNum,
              gamesInMatchup: config.gamesPerMatchup,
              currentStrategy1: strategies[i].name,
              currentStrategy2: strategies[j].name,
              currentGridSize: gridSize,
              elapsedMs: performance.now() - startTime,
            });
          } : undefined
        );

        matchups.push(matchupResult);
      }
    }
  }

  const rankings = calculateRankings(strategies, matchups);
  const crossTable = generateCrossTable(strategies, matchups);

  return {
    tournamentId: config.experimentId || generateExperimentId(),
    timestamp: new Date().toISOString(),
    strategies,
    gridSizes,
    gamesPerMatchup: config.gamesPerMatchup,
    matchups,
    rankings,
    crossTable,
  };
};

export const calculateRankings = (
  strategies: AIStrategy[],
  matchups: MatchupResult[]
): StrategyRanking[] => {
  const stats = new Map<string, {
    wins: number;
    losses: number;
    draws: number;
    games: number;
    scoreDiff: number;
  }>();

  for (const strategy of strategies) {
    stats.set(strategy.name, { wins: 0, losses: 0, draws: 0, games: 0, scoreDiff: 0 });
  }

  for (const matchup of matchups) {
    const p1Stats = stats.get(matchup.player1Strategy.name)!;
    const p2Stats = stats.get(matchup.player2Strategy.name)!;

    p1Stats.wins += matchup.player1Wins;
    p1Stats.losses += matchup.player2Wins;
    p1Stats.draws += matchup.draws;
    p1Stats.games += matchup.totalGames;
    p1Stats.scoreDiff += matchup.scoreDifferentialStats.mean * matchup.totalGames;

    p2Stats.wins += matchup.player2Wins;
    p2Stats.losses += matchup.player1Wins;
    p2Stats.draws += matchup.draws;
    p2Stats.games += matchup.totalGames;
    p2Stats.scoreDiff -= matchup.scoreDifferentialStats.mean * matchup.totalGames;
  }

  const gameResults: { player1Index: number; player2Index: number; winner: number }[] = [];
  for (const matchup of matchups) {
    const p1Index = strategies.findIndex(s => s.name === matchup.player1Strategy.name);
    const p2Index = strategies.findIndex(s => s.name === matchup.player2Strategy.name);
    for (const game of matchup.games) {
      gameResults.push({ player1Index: p1Index, player2Index: p2Index, winner: game.winner });
    }
  }

  const eloRatings = calculateEloRatings(strategies, gameResults);

  const rankings: StrategyRanking[] = strategies.map(strategy => {
    const s = stats.get(strategy.name)!;
    return {
      strategy,
      totalWins: s.wins,
      totalLosses: s.losses,
      totalDraws: s.draws,
      totalGames: s.games,
      overallWinRate: s.games > 0 ? s.wins / s.games : 0,
      avgScoreDifferential: s.games > 0 ? s.scoreDiff / s.games : 0,
      eloRating: eloRatings.get(strategy.name),
      rank: 0,
    };
  });

  rankings.sort((a, b) => {
    if (b.overallWinRate !== a.overallWinRate) {
      return b.overallWinRate - a.overallWinRate;
    }
    return b.avgScoreDifferential - a.avgScoreDifferential;
  });

  rankings.forEach((r, i) => r.rank = i + 1);

  return rankings;
};

export const generateCrossTable = (
  strategies: AIStrategy[],
  matchups: MatchupResult[]
): CrossTableEntry[][] => {
  const table: CrossTableEntry[][] = [];

  for (let i = 0; i < strategies.length; i++) {
    const row: CrossTableEntry[] = [];
    for (let j = 0; j < strategies.length; j++) {
      if (i === j) {
        row.push({
          player1Strategy: strategies[i].name,
          player2Strategy: strategies[j].name,
          player1WinRate: -1,
          totalGames: 0,
        });
      } else {
        const relevantMatchups = matchups.filter(
          m => m.player1Strategy.name === strategies[i].name &&
               m.player2Strategy.name === strategies[j].name
        );

        const totalWins = relevantMatchups.reduce((sum, m) => sum + m.player1Wins, 0);
        const totalGames = relevantMatchups.reduce((sum, m) => sum + m.totalGames, 0);

        row.push({
          player1Strategy: strategies[i].name,
          player2Strategy: strategies[j].name,
          player1WinRate: totalGames > 0 ? totalWins / totalGames : 0,
          totalGames,
        });
      }
    }
    table.push(row);
  }

  return table;
};

export const compareStrategies = (
  strategy1: AIStrategy,
  strategy2: AIStrategy,
  matchups: MatchupResult[],
  gridSize?: number
): StrategyComparison => {
  const relevantMatchups = matchups.filter(m => {
    const isMatchup = (
      (m.player1Strategy.name === strategy1.name && m.player2Strategy.name === strategy2.name) ||
      (m.player1Strategy.name === strategy2.name && m.player2Strategy.name === strategy1.name)
    );
    return isMatchup && (gridSize === undefined || m.gridSize === gridSize);
  });

  let s1Wins = 0;
  let s2Wins = 0;
  let totalGames = 0;

  for (const matchup of relevantMatchups) {
    if (matchup.player1Strategy.name === strategy1.name) {
      s1Wins += matchup.player1Wins;
      s2Wins += matchup.player2Wins;
    } else {
      s1Wins += matchup.player2Wins;
      s2Wins += matchup.player1Wins;
    }
    totalGames += matchup.totalGames;
  }

  const s1WinRate = calculateWinRateAnalysis(s1Wins, totalGames);
  const s2WinRate = calculateWinRateAnalysis(s2Wins, totalGames);

  const hypothesisTest = twoProportionZTest(s1Wins, totalGames, s2Wins, totalGames);

  let dominance: 'strategy1' | 'strategy2' | 'none' | 'inconclusive';
  if (!hypothesisTest.rejectNull) {
    dominance = 'inconclusive';
  } else if (s1WinRate.winRate > s2WinRate.winRate) {
    dominance = 'strategy1';
  } else if (s2WinRate.winRate > s1WinRate.winRate) {
    dominance = 'strategy2';
  } else {
    dominance = 'none';
  }

  return {
    strategy1,
    strategy2,
    gridSize: gridSize || 0,
    strategy1WinRate: s1WinRate,
    strategy2WinRate: s2WinRate,
    hypothesisTest,
    dominance,
  };
};

export const formatTournamentResults = (tournament: TournamentResult): string => {
  let output = '';

  output += '\n' + '='.repeat(70) + '\n';
  output += '                    TOURNAMENT RESULTS\n';
  output += '='.repeat(70) + '\n\n';

  output += `Tournament ID: ${tournament.tournamentId}\n`;
  output += `Timestamp: ${tournament.timestamp}\n`;
  output += `Grid Sizes: ${tournament.gridSizes.join(', ')}\n`;
  output += `Games per Matchup: ${tournament.gamesPerMatchup}\n`;
  output += `Total Strategies: ${tournament.strategies.length}\n\n`;

  output += '-'.repeat(70) + '\n';
  output += '                    FINAL RANKINGS\n';
  output += '-'.repeat(70) + '\n\n';

  output += 'Rank | Strategy                 | Win Rate | Elo   | Avg Score Diff\n';
  output += '-'.repeat(70) + '\n';

  for (const ranking of tournament.rankings) {
    const rank = ranking.rank.toString().padStart(4);
    const name = ranking.strategy.name.padEnd(24);
    const winRate = (ranking.overallWinRate * 100).toFixed(1).padStart(6) + '%';
    const elo = ranking.eloRating ? Math.round(ranking.eloRating).toString().padStart(5) : '  N/A';
    const scoreDiff = ranking.avgScoreDifferential >= 0
      ? '+' + ranking.avgScoreDifferential.toFixed(2)
      : ranking.avgScoreDifferential.toFixed(2);

    output += `${rank} | ${name} | ${winRate} | ${elo} | ${scoreDiff.padStart(14)}\n`;
  }

  output += '\n' + '-'.repeat(70) + '\n';
  output += '                    CROSS TABLE (Win Rates)\n';
  output += '-'.repeat(70) + '\n\n';

  const maxNameLen = Math.max(...tournament.strategies.map(s => s.name.length), 8);
  const colWidth = 8;

  output += ' '.repeat(maxNameLen + 2) + '|';
  for (const strategy of tournament.strategies) {
    output += strategy.name.substring(0, colWidth).padStart(colWidth) + '|';
  }
  output += '\n';
  output += '-'.repeat(maxNameLen + 2) + '+' + ('-'.repeat(colWidth) + '+').repeat(tournament.strategies.length) + '\n';

  for (let i = 0; i < tournament.strategies.length; i++) {
    output += tournament.strategies[i].name.padEnd(maxNameLen + 2) + '|';
    for (let j = 0; j < tournament.strategies.length; j++) {
      const entry = tournament.crossTable[i][j];
      if (i === j) {
        output += '   ---  |';
      } else {
        output += (entry.player1WinRate * 100).toFixed(1).padStart(6) + '% |';
      }
    }
    output += '\n';
  }

  return output;
};

export const formatMatchupDetails = (matchup: MatchupResult): string => {
  let output = '';

  output += `\n${matchup.player1Strategy.name} vs ${matchup.player2Strategy.name} (${matchup.gridSize}x${matchup.gridSize})\n`;
  output += '-'.repeat(60) + '\n';
  output += `Games: ${matchup.totalGames} | P1 Wins: ${matchup.player1Wins} | P2 Wins: ${matchup.player2Wins} | Draws: ${matchup.draws}\n`;
  output += `P1 Win Rate: ${(matchup.player1WinRate.winRate * 100).toFixed(1)}% `;
  output += `[${(matchup.player1WinRate.confidenceInterval95.lower * 100).toFixed(1)}%, `;
  output += `${(matchup.player1WinRate.confidenceInterval95.upper * 100).toFixed(1)}%]\n`;
  output += `P1 Avg Score: ${matchup.player1ScoreStats.mean.toFixed(2)} (SD: ${matchup.player1ScoreStats.standardDeviation.toFixed(2)})\n`;
  output += `P2 Avg Score: ${matchup.player2ScoreStats.mean.toFixed(2)} (SD: ${matchup.player2ScoreStats.standardDeviation.toFixed(2)})\n`;
  output += `Avg Score Diff: ${matchup.scoreDifferentialStats.mean.toFixed(2)} (SD: ${matchup.scoreDifferentialStats.standardDeviation.toFixed(2)})\n`;
  output += `Avg Game Length: ${matchup.avgGameLengthMoves.toFixed(1)} moves\n`;

  if (matchup.avgGameTimeMs) {
    output += `Avg Game Time: ${matchup.avgGameTimeMs.toFixed(1)} ms\n`;
  }

  return output;
};
