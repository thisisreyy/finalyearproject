export type AIDifficulty = 'easy' | 'medium' | 'hard';

export type AIStrategyType =
  | 'random'
  | 'greedy'
  | 'easy'
  | 'medium'
  | 'hard'
  | 'minimax'
  | 'mcts'
  | 'alphabeta';

export interface AIStrategy {
  name: string;
  type: AIStrategyType;
  description: string;
  parameters?: Record<string, number | string | boolean>;
}

export interface MoveMetrics {
  decisionTimeMs: number;
  nodesEvaluated?: number;
  searchDepth?: number;
  branchingFactor?: number;
  moveNumber: number;
  availableMoves: number;
  scoringMovesAvailable: number;
  safeMovesAvailable: number;
}

export interface GameResult {
  gameId: number;
  player1AI: AIStrategyType;
  player2AI: AIStrategyType;
  player1Score: number;
  player2Score: number;
  winner: number;
  totalMoves: number;
  gameTimeMs?: number;
  moveMetrics?: MoveMetrics[];
  player1Parameters?: Record<string, number | string | boolean>;
  player2Parameters?: Record<string, number | string | boolean>;
}

export interface BatchResult {
  batchName: string;
  player1AI: AIStrategyType;
  player2AI: AIStrategyType;
  totalGames: number;
  player1Wins: number;
  player2Wins: number;
  draws: number;
  avgPlayer1Score: number;
  avgPlayer2Score: number;
  games: GameResult[];
  gridSize?: number;
}

export interface MirrorTestResult {
  testName: string;
  normalBatch: BatchResult;
  mirroredBatch: BatchResult;
  consistencyScore: number;
  analysis: string;
}

export interface EndgameTestResult {
  testName: string;
  description: string;
  expectedBehavior: string;
  actualMove: { from: { row: number; col: number }; to: { row: number; col: number } } | null;
  chainSizeOpened: number;
  passed: boolean;
  details: string;
}

export interface StatisticalSummary {
  mean: number;
  median: number;
  standardDeviation: number;
  variance: number;
  min: number;
  max: number;
  confidenceInterval95: { lower: number; upper: number };
  sampleSize: number;
}

export interface WinRateAnalysis {
  winRate: number;
  confidenceInterval95: { lower: number; upper: number };
  standardError: number;
  sampleSize: number;
}

export interface MatchupResult {
  player1Strategy: AIStrategy;
  player2Strategy: AIStrategy;
  gridSize: number;
  totalGames: number;
  player1Wins: number;
  player2Wins: number;
  draws: number;
  player1WinRate: WinRateAnalysis;
  player2WinRate: WinRateAnalysis;
  player1ScoreStats: StatisticalSummary;
  player2ScoreStats: StatisticalSummary;
  scoreDifferentialStats: StatisticalSummary;
  avgGameLengthMoves: number;
  avgGameTimeMs?: number;
  games: GameResult[];
}

export interface TournamentResult {
  tournamentId: string;
  timestamp: string;
  strategies: AIStrategy[];
  gridSizes: number[];
  gamesPerMatchup: number;
  matchups: MatchupResult[];
  rankings: StrategyRanking[];
  crossTable: CrossTableEntry[][];
}

export interface StrategyRanking {
  strategy: AIStrategy;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  totalGames: number;
  overallWinRate: number;
  avgScoreDifferential: number;
  eloRating?: number;
  rank: number;
}

export interface CrossTableEntry {
  player1Strategy: string;
  player2Strategy: string;
  player1WinRate: number;
  totalGames: number;
}

export interface HypothesisTest {
  testName: string;
  testType: 'two-proportion-z' | 'paired-t' | 'wilcoxon' | 'chi-square';
  nullHypothesis: string;
  alternativeHypothesis: string;
  testStatistic: number;
  pValue: number;
  significanceLevel: number;
  rejectNull: boolean;
  effectSize?: number;
  effectSizeInterpretation?: string;
  confidenceInterval?: { lower: number; upper: number };
}

export interface StrategyComparison {
  strategy1: AIStrategy;
  strategy2: AIStrategy;
  gridSize: number;
  strategy1WinRate: WinRateAnalysis;
  strategy2WinRate: WinRateAnalysis;
  hypothesisTest: HypothesisTest;
  dominance: 'strategy1' | 'strategy2' | 'none' | 'inconclusive';
}

export interface GridSizeAnalysis {
  gridSize: number;
  totalGames: number;
  avgGameLength: number;
  avgDecisionTimeMs: number;
  complexityMetrics: {
    totalPossibleLines: number;
    stateSpaceEstimate: number;
    avgBranchingFactor: number;
  };
  strategyPerformance: Map<string, WinRateAnalysis>;
}

export interface ExperimentConfig {
  experimentId: string;
  name: string;
  description: string;
  timestamp: string;
  randomSeed?: number;
  strategies: AIStrategy[];
  gridSizes: number[];
  gamesPerMatchup: number;
  enableDetailedMetrics: boolean;
  enableMoveTracking: boolean;
  timeout?: number;
}

export interface ExperimentResults {
  timestamp: string;
  config?: ExperimentConfig;
  batches: BatchResult[];
  mirrorTests: MirrorTestResult[];
  endgameTests: EndgameTestResult[];
  tournament?: TournamentResult;
  strategyComparisons?: StrategyComparison[];
  gridSizeAnalyses?: GridSizeAnalysis[];
  summary: {
    totalGamesRun: number;
    hardAIWinRateAsPlayer1: number;
    hardAIWinRateAsPlayer2: number;
    overallHardAIWinRate: number;
    endgameTestsPassed: number;
    endgameTestsTotal: number;
  };
}

export interface PerformanceProfile {
  strategyName: string;
  avgDecisionTimeMs: StatisticalSummary;
  avgNodesEvaluated?: StatisticalSummary;
  avgSearchDepth?: StatisticalSummary;
  timeByGamePhase: {
    opening: StatisticalSummary;
    midgame: StatisticalSummary;
    endgame: StatisticalSummary;
  };
}

export interface OpeningAnalysis {
  openingSequence: string[];
  occurrences: number;
  player1WinRate: number;
  player2WinRate: number;
  avgGameLength: number;
}

export interface ChainAnalysis {
  avgChainsFormed: number;
  avgChainLength: number;
  chainCaptureRate: number;
  doubleDealingFrequency: number;
}

export interface DetailedGameAnalysis {
  gameResult: GameResult;
  chainAnalysis: ChainAnalysis;
  criticalMoves: {
    moveNumber: number;
    description: string;
    impact: number;
  }[];
  turningPoint?: number;
  blunders: {
    player: number;
    moveNumber: number;
    expectedScoreLoss: number;
  }[];
}
