export type AIDifficulty = 'easy' | 'medium' | 'hard';

export interface GameResult {
  gameId: number;
  player1AI: AIDifficulty;
  player2AI: AIDifficulty;
  player1Score: number;
  player2Score: number;
  winner: number;
  totalMoves: number;
}

export interface BatchResult {
  batchName: string;
  player1AI: AIDifficulty;
  player2AI: AIDifficulty;
  totalGames: number;
  player1Wins: number;
  player2Wins: number;
  draws: number;
  avgPlayer1Score: number;
  avgPlayer2Score: number;
  games: GameResult[];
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

export interface ExperimentResults {
  timestamp: string;
  batches: BatchResult[];
  mirrorTests: MirrorTestResult[];
  endgameTests: EndgameTestResult[];
  summary: {
    totalGamesRun: number;
    hardAIWinRateAsPlayer1: number;
    hardAIWinRateAsPlayer2: number;
    overallHardAIWinRate: number;
    endgameTestsPassed: number;
    endgameTestsTotal: number;
  };
}
