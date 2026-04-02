import { ExperimentConfig, AIStrategy } from './types';
import { PREDEFINED_STRATEGIES } from './strategies';

let randomSeed = Date.now();

export const setRandomSeed = (seed: number): void => {
  randomSeed = seed;
};

export const seededRandom = (): number => {
  randomSeed = (randomSeed * 1103515245 + 12345) & 0x7fffffff;
  return randomSeed / 0x7fffffff;
};

export const generateExperimentId = (): string => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `exp-${timestamp}-${random}`;
};

export const createExperimentConfig = (
  options: Partial<ExperimentConfig> & { name: string }
): ExperimentConfig => {
  return {
    experimentId: options.experimentId || generateExperimentId(),
    name: options.name,
    description: options.description || '',
    timestamp: options.timestamp || new Date().toISOString(),
    randomSeed: options.randomSeed,
    strategies: options.strategies || PREDEFINED_STRATEGIES.slice(0, 5),
    gridSizes: options.gridSizes || [3, 4, 5],
    gamesPerMatchup: options.gamesPerMatchup || 100,
    enableDetailedMetrics: options.enableDetailedMetrics ?? true,
    enableMoveTracking: options.enableMoveTracking ?? false,
    timeout: options.timeout,
  };
};

export const PRESET_CONFIGS = {
  quick: createExperimentConfig({
    name: 'Quick Test',
    description: 'Fast validation run with minimal games',
    strategies: PREDEFINED_STRATEGIES.filter(s => ['easy', 'medium', 'hard'].includes(s.type)),
    gridSizes: [3, 4],
    gamesPerMatchup: 10,
    enableDetailedMetrics: false,
  }),

  standard: createExperimentConfig({
    name: 'Standard Evaluation',
    description: 'Standard experiment with moderate sample size for reliable statistics',
    strategies: PREDEFINED_STRATEGIES.filter(s => ['random', 'greedy', 'easy', 'medium', 'hard'].includes(s.type)),
    gridSizes: [3, 4, 5],
    gamesPerMatchup: 50,
    enableDetailedMetrics: true,
  }),

  comprehensive: createExperimentConfig({
    name: 'Comprehensive Analysis',
    description: 'Full experiment suite with all strategies and grid sizes',
    strategies: PREDEFINED_STRATEGIES,
    gridSizes: [3, 4, 5, 6, 7],
    gamesPerMatchup: 100,
    enableDetailedMetrics: true,
    enableMoveTracking: true,
  }),

  dissertation: createExperimentConfig({
    name: 'Dissertation-Level Experiment',
    description: 'Large-scale experiment for academic research with high statistical power',
    strategies: PREDEFINED_STRATEGIES,
    gridSizes: [3, 4, 5, 6, 7],
    gamesPerMatchup: 500,
    enableDetailedMetrics: true,
    enableMoveTracking: true,
  }),

  algorithmComparison: createExperimentConfig({
    name: 'Algorithm Comparison Study',
    description: 'Focused comparison of search-based algorithms',
    strategies: PREDEFINED_STRATEGIES.filter(s =>
      ['hard', 'minimax', 'alphabeta'].includes(s.type)
    ),
    gridSizes: [3, 4, 5],
    gamesPerMatchup: 200,
    enableDetailedMetrics: true,
    enableMoveTracking: true,
  }),

  scalabilityTest: createExperimentConfig({
    name: 'Scalability Analysis',
    description: 'Test algorithm performance across increasing grid sizes',
    strategies: PREDEFINED_STRATEGIES.filter(s =>
      ['medium', 'hard', 'alphabeta'].includes(s.type)
    ),
    gridSizes: [3, 4, 5, 6, 7, 8],
    gamesPerMatchup: 30,
    enableDetailedMetrics: true,
  }),

  baselineComparison: createExperimentConfig({
    name: 'Baseline Comparison',
    description: 'Compare advanced AI against random and greedy baselines',
    strategies: PREDEFINED_STRATEGIES.filter(s =>
      ['random', 'greedy', 'hard'].includes(s.type)
    ),
    gridSizes: [3, 4, 5, 6],
    gamesPerMatchup: 200,
    enableDetailedMetrics: true,
  }),
};

export const validateConfig = (config: ExperimentConfig): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!config.name || config.name.trim() === '') {
    errors.push('Experiment name is required');
  }

  if (!config.strategies || config.strategies.length < 2) {
    errors.push('At least 2 strategies are required for comparison');
  }

  if (!config.gridSizes || config.gridSizes.length === 0) {
    errors.push('At least one grid size is required');
  }

  for (const size of config.gridSizes) {
    if (size < 2 || size > 10) {
      errors.push(`Invalid grid size: ${size}. Must be between 2 and 10`);
    }
  }

  if (config.gamesPerMatchup < 1) {
    errors.push('Games per matchup must be at least 1');
  }

  if (config.gamesPerMatchup < 30) {
    errors.push('Warning: Sample size below 30 may not provide reliable statistics');
  }

  return { valid: errors.length === 0, errors };
};

export const estimateRuntime = (config: ExperimentConfig): {
  estimatedMinutes: number;
  totalGames: number;
  totalMatchups: number;
} => {
  const numStrategies = config.strategies.length;
  const numGridSizes = config.gridSizes.length;
  const matchupsPerGrid = numStrategies * (numStrategies - 1);
  const totalMatchups = matchupsPerGrid * numGridSizes;
  const totalGames = totalMatchups * config.gamesPerMatchup;

  const avgMovesPerGame = config.gridSizes.reduce((sum, size) => {
    return sum + 2 * size * (size + 1);
  }, 0) / numGridSizes;

  const hasSlowStrategies = config.strategies.some(s =>
    ['minimax', 'alphabeta', 'mcts'].includes(s.type)
  );

  const msPerMove = hasSlowStrategies ? 50 : 5;
  const estimatedMs = totalGames * avgMovesPerGame * msPerMove;
  const estimatedMinutes = estimatedMs / 60000;

  return {
    estimatedMinutes: Math.ceil(estimatedMinutes),
    totalGames,
    totalMatchups,
  };
};

export const formatConfigSummary = (config: ExperimentConfig): string => {
  const runtime = estimateRuntime(config);
  const strategyNames = config.strategies.map(s => s.name).join(', ');

  return `
Experiment: ${config.name}
ID: ${config.experimentId}
Description: ${config.description}
Timestamp: ${config.timestamp}

Strategies (${config.strategies.length}): ${strategyNames}
Grid Sizes: ${config.gridSizes.join(', ')}
Games per Matchup: ${config.gamesPerMatchup}

Estimated Runtime: ~${runtime.estimatedMinutes} minutes
Total Matchups: ${runtime.totalMatchups}
Total Games: ${runtime.totalGames}

Detailed Metrics: ${config.enableDetailedMetrics ? 'Enabled' : 'Disabled'}
Move Tracking: ${config.enableMoveTracking ? 'Enabled' : 'Disabled'}
${config.randomSeed ? `Random Seed: ${config.randomSeed}` : 'Random Seed: Not set (non-deterministic)'}
`.trim();
};

export const cloneConfig = (config: ExperimentConfig, overrides?: Partial<ExperimentConfig>): ExperimentConfig => {
  return {
    ...config,
    experimentId: generateExperimentId(),
    timestamp: new Date().toISOString(),
    strategies: [...config.strategies],
    gridSizes: [...config.gridSizes],
    ...overrides,
  };
};

export const createStrategySubset = (
  strategies: AIStrategy[],
  types: string[]
): AIStrategy[] => {
  return strategies.filter(s => types.includes(s.type));
};
