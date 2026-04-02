import { StatisticalSummary, WinRateAnalysis, HypothesisTest, AIStrategy } from './types';

export const calculateMean = (values: number[]): number => {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
};

export const calculateMedian = (values: number[]): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export const calculateVariance = (values: number[], mean?: number): number => {
  if (values.length < 2) return 0;
  const m = mean ?? calculateMean(values);
  return values.reduce((sum, v) => sum + Math.pow(v - m, 2), 0) / (values.length - 1);
};

export const calculateStandardDeviation = (values: number[], mean?: number): number => {
  return Math.sqrt(calculateVariance(values, mean));
};

export const calculateStandardError = (standardDeviation: number, sampleSize: number): number => {
  if (sampleSize < 1) return 0;
  return standardDeviation / Math.sqrt(sampleSize);
};

const getZScore = (confidenceLevel: number): number => {
  const zScores: Record<number, number> = {
    0.90: 1.645,
    0.95: 1.96,
    0.99: 2.576,
  };
  return zScores[confidenceLevel] || 1.96;
};

const getTCritical = (df: number, confidenceLevel: number = 0.95): number => {
  const alpha = 1 - confidenceLevel;
  const tValues: Record<number, Record<number, number>> = {
    0.05: {
      1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571,
      6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228,
      15: 2.131, 20: 2.086, 25: 2.060, 30: 2.042, 40: 2.021,
      50: 2.009, 60: 2.000, 80: 1.990, 100: 1.984, 120: 1.980,
    },
    0.01: {
      1: 63.657, 2: 9.925, 3: 5.841, 4: 4.604, 5: 4.032,
      6: 3.707, 7: 3.499, 8: 3.355, 9: 3.250, 10: 3.169,
      15: 2.947, 20: 2.845, 25: 2.787, 30: 2.750, 40: 2.704,
      50: 2.678, 60: 2.660, 80: 2.639, 100: 2.626, 120: 2.617,
    },
  };

  const table = tValues[alpha] || tValues[0.05];
  const dfs = Object.keys(table).map(Number).sort((a, b) => a - b);

  if (df >= 120) return alpha === 0.01 ? 2.576 : 1.96;

  for (let i = 0; i < dfs.length - 1; i++) {
    if (df >= dfs[i] && df < dfs[i + 1]) {
      const t1 = table[dfs[i]];
      const t2 = table[dfs[i + 1]];
      const ratio = (df - dfs[i]) / (dfs[i + 1] - dfs[i]);
      return t1 + ratio * (t2 - t1);
    }
  }

  return table[dfs[dfs.length - 1]];
};

export const calculateConfidenceInterval = (
  mean: number,
  standardError: number,
  sampleSize: number,
  confidenceLevel: number = 0.95
): { lower: number; upper: number } => {
  const df = sampleSize - 1;
  const tCritical = sampleSize > 30 ? getZScore(confidenceLevel) : getTCritical(df, confidenceLevel);
  const margin = tCritical * standardError;
  return { lower: mean - margin, upper: mean + margin };
};

export const calculateStatisticalSummary = (values: number[]): StatisticalSummary => {
  if (values.length === 0) {
    return {
      mean: 0,
      median: 0,
      standardDeviation: 0,
      variance: 0,
      min: 0,
      max: 0,
      confidenceInterval95: { lower: 0, upper: 0 },
      sampleSize: 0,
    };
  }

  const mean = calculateMean(values);
  const variance = calculateVariance(values, mean);
  const standardDeviation = Math.sqrt(variance);
  const standardError = calculateStandardError(standardDeviation, values.length);

  return {
    mean,
    median: calculateMedian(values),
    standardDeviation,
    variance,
    min: Math.min(...values),
    max: Math.max(...values),
    confidenceInterval95: calculateConfidenceInterval(mean, standardError, values.length),
    sampleSize: values.length,
  };
};

export const calculateWinRateAnalysis = (wins: number, totalGames: number): WinRateAnalysis => {
  if (totalGames === 0) {
    return {
      winRate: 0,
      confidenceInterval95: { lower: 0, upper: 0 },
      standardError: 0,
      sampleSize: 0,
    };
  }

  const winRate = wins / totalGames;
  const standardError = Math.sqrt((winRate * (1 - winRate)) / totalGames);
  const z = 1.96;

  const denominator = 1 + (z * z) / totalGames;
  const center = winRate + (z * z) / (2 * totalGames);
  const margin = z * Math.sqrt((winRate * (1 - winRate) + (z * z) / (4 * totalGames)) / totalGames);

  const lower = Math.max(0, (center - margin) / denominator);
  const upper = Math.min(1, (center + margin) / denominator);

  return {
    winRate,
    confidenceInterval95: { lower, upper },
    standardError,
    sampleSize: totalGames,
  };
};

const standardNormalCDF = (z: number): number => {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = z < 0 ? -1 : 1;
  z = Math.abs(z);

  const t = 1.0 / (1.0 + p * z);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-z * z / 2);

  return 0.5 * (1.0 + sign * y);
};

export const twoProportionZTest = (
  wins1: number,
  total1: number,
  wins2: number,
  total2: number,
  significanceLevel: number = 0.05
): HypothesisTest => {
  const p1 = wins1 / total1;
  const p2 = wins2 / total2;
  const pooledP = (wins1 + wins2) / (total1 + total2);

  const standardError = Math.sqrt(pooledP * (1 - pooledP) * (1 / total1 + 1 / total2));
  const zStatistic = standardError > 0 ? (p1 - p2) / standardError : 0;

  const pValue = 2 * (1 - standardNormalCDF(Math.abs(zStatistic)));

  const h = Math.abs(p1 - p2);
  let effectSizeInterpretation = 'negligible';
  if (h >= 0.8) effectSizeInterpretation = 'large';
  else if (h >= 0.5) effectSizeInterpretation = 'medium';
  else if (h >= 0.2) effectSizeInterpretation = 'small';

  const z = 1.96;
  const seDiff = Math.sqrt((p1 * (1 - p1)) / total1 + (p2 * (1 - p2)) / total2);
  const diffCI = {
    lower: (p1 - p2) - z * seDiff,
    upper: (p1 - p2) + z * seDiff,
  };

  return {
    testName: 'Two-Proportion Z-Test',
    testType: 'two-proportion-z',
    nullHypothesis: 'The two proportions are equal (p1 = p2)',
    alternativeHypothesis: 'The two proportions are not equal (p1 != p2)',
    testStatistic: zStatistic,
    pValue,
    significanceLevel,
    rejectNull: pValue < significanceLevel,
    effectSize: h,
    effectSizeInterpretation,
    confidenceInterval: diffCI,
  };
};

export const pairedTTest = (
  sample1: number[],
  sample2: number[],
  significanceLevel: number = 0.05
): HypothesisTest => {
  if (sample1.length !== sample2.length || sample1.length === 0) {
    return {
      testName: 'Paired T-Test',
      testType: 'paired-t',
      nullHypothesis: 'The mean difference is zero',
      alternativeHypothesis: 'The mean difference is not zero',
      testStatistic: 0,
      pValue: 1,
      significanceLevel,
      rejectNull: false,
      effectSize: 0,
      effectSizeInterpretation: 'N/A - Invalid input',
    };
  }

  const differences = sample1.map((v, i) => v - sample2[i]);
  const meanDiff = calculateMean(differences);
  const stdDiff = calculateStandardDeviation(differences);
  const n = differences.length;
  const se = stdDiff / Math.sqrt(n);

  const tStatistic = se > 0 ? meanDiff / se : 0;
  const df = n - 1;

  const pValue = 2 * (1 - studentTCDF(Math.abs(tStatistic), df));

  const cohensD = stdDiff > 0 ? meanDiff / stdDiff : 0;
  let effectSizeInterpretation = 'negligible';
  if (Math.abs(cohensD) >= 0.8) effectSizeInterpretation = 'large';
  else if (Math.abs(cohensD) >= 0.5) effectSizeInterpretation = 'medium';
  else if (Math.abs(cohensD) >= 0.2) effectSizeInterpretation = 'small';

  const tCrit = getTCritical(df);
  const ci = {
    lower: meanDiff - tCrit * se,
    upper: meanDiff + tCrit * se,
  };

  return {
    testName: 'Paired T-Test',
    testType: 'paired-t',
    nullHypothesis: 'The mean difference is zero',
    alternativeHypothesis: 'The mean difference is not zero',
    testStatistic: tStatistic,
    pValue,
    significanceLevel,
    rejectNull: pValue < significanceLevel,
    effectSize: cohensD,
    effectSizeInterpretation,
    confidenceInterval: ci,
  };
};

const studentTCDF = (t: number, df: number): number => {
  if (df >= 30) {
    return standardNormalCDF(t);
  }

  const x = df / (df + t * t);
  const beta = incompleteBeta(df / 2, 0.5, x);
  return t >= 0 ? 1 - beta / 2 : beta / 2;
};

const incompleteBeta = (a: number, b: number, x: number): number => {
  if (x === 0) return 0;
  if (x === 1) return 1;

  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) +
    a * Math.log(x) + b * Math.log(1 - x)
  );

  if (x < (a + 1) / (a + b + 2)) {
    return bt * betaCF(a, b, x) / a;
  } else {
    return 1 - bt * betaCF(b, a, 1 - x) / b;
  }
};

const betaCF = (a: number, b: number, x: number): number => {
  const maxIterations = 100;
  const epsilon = 1e-14;

  let qab = a + b;
  let qap = a + 1;
  let qam = a - 1;
  let c = 1;
  let d = 1 - qab * x / qap;

  if (Math.abs(d) < epsilon) d = epsilon;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= maxIterations; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < epsilon) d = epsilon;
    c = 1 + aa / c;
    if (Math.abs(c) < epsilon) c = epsilon;
    d = 1 / d;
    h *= d * c;

    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < epsilon) d = epsilon;
    c = 1 + aa / c;
    if (Math.abs(c) < epsilon) c = epsilon;
    d = 1 / d;
    const del = d * c;
    h *= del;

    if (Math.abs(del - 1) < epsilon) break;
  }

  return h;
};

const logGamma = (z: number): number => {
  const g = 7;
  const coefficients = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];

  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }

  z -= 1;
  let x = coefficients[0];
  for (let i = 1; i < g + 2; i++) {
    x += coefficients[i] / (z + i);
  }

  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
};

export const chiSquareTest = (
  observed: number[][],
  significanceLevel: number = 0.05
): HypothesisTest => {
  const rows = observed.length;
  const cols = observed[0].length;

  const rowTotals = observed.map(row => row.reduce((a, b) => a + b, 0));
  const colTotals: number[] = [];
  for (let j = 0; j < cols; j++) {
    colTotals.push(observed.reduce((sum, row) => sum + row[j], 0));
  }
  const total = rowTotals.reduce((a, b) => a + b, 0);

  let chiSquare = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const expected = (rowTotals[i] * colTotals[j]) / total;
      if (expected > 0) {
        chiSquare += Math.pow(observed[i][j] - expected, 2) / expected;
      }
    }
  }

  const df = (rows - 1) * (cols - 1);
  const pValue = 1 - chiSquareCDF(chiSquare, df);

  const cramersV = Math.sqrt(chiSquare / (total * Math.min(rows - 1, cols - 1)));
  let effectSizeInterpretation = 'negligible';
  if (cramersV >= 0.5) effectSizeInterpretation = 'large';
  else if (cramersV >= 0.3) effectSizeInterpretation = 'medium';
  else if (cramersV >= 0.1) effectSizeInterpretation = 'small';

  return {
    testName: 'Chi-Square Test of Independence',
    testType: 'chi-square',
    nullHypothesis: 'The variables are independent',
    alternativeHypothesis: 'The variables are not independent',
    testStatistic: chiSquare,
    pValue,
    significanceLevel,
    rejectNull: pValue < significanceLevel,
    effectSize: cramersV,
    effectSizeInterpretation,
  };
};

const chiSquareCDF = (x: number, k: number): number => {
  if (x < 0) return 0;
  return lowerIncompleteGamma(k / 2, x / 2) / gamma(k / 2);
};

const gamma = (z: number): number => {
  return Math.exp(logGamma(z));
};

const lowerIncompleteGamma = (s: number, x: number): number => {
  if (x < 0) return 0;
  if (x === 0) return 0;

  if (x < s + 1) {
    let sum = 1 / s;
    let term = 1 / s;
    for (let n = 1; n < 100; n++) {
      term *= x / (s + n);
      sum += term;
      if (Math.abs(term) < 1e-10 * Math.abs(sum)) break;
    }
    return sum * Math.exp(-x + s * Math.log(x) - logGamma(s));
  } else {
    return gamma(s) - upperIncompleteGamma(s, x);
  }
};

const upperIncompleteGamma = (s: number, x: number): number => {
  let a = 1 - s;
  let b = a + x + 1;
  let c = 0;
  let d = 1 / b;
  let h = d;

  for (let i = 1; i < 100; i++) {
    const an = -i * (i - s);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = b + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-10) break;
  }

  return Math.exp(-x + s * Math.log(x) - logGamma(s)) * h;
};

export const calculateEloRating = (
  currentRating: number,
  opponentRating: number,
  score: number,
  kFactor: number = 32
): number => {
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - currentRating) / 400));
  return currentRating + kFactor * (score - expectedScore);
};

export const calculateEloRatings = (
  strategies: AIStrategy[],
  results: { player1Index: number; player2Index: number; winner: number }[],
  initialRating: number = 1500,
  kFactor: number = 32
): Map<string, number> => {
  const ratings = new Map<string, number>();
  strategies.forEach(s => ratings.set(s.name, initialRating));

  for (const result of results) {
    const p1Name = strategies[result.player1Index].name;
    const p2Name = strategies[result.player2Index].name;
    const p1Rating = ratings.get(p1Name) || initialRating;
    const p2Rating = ratings.get(p2Name) || initialRating;

    let p1Score: number;
    let p2Score: number;

    if (result.winner === 1) {
      p1Score = 1;
      p2Score = 0;
    } else if (result.winner === 2) {
      p1Score = 0;
      p2Score = 1;
    } else {
      p1Score = 0.5;
      p2Score = 0.5;
    }

    const newP1Rating = calculateEloRating(p1Rating, p2Rating, p1Score, kFactor);
    const newP2Rating = calculateEloRating(p2Rating, p1Rating, p2Score, kFactor);

    ratings.set(p1Name, newP1Rating);
    ratings.set(p2Name, newP2Rating);
  }

  return ratings;
};

export const formatPValue = (pValue: number): string => {
  if (pValue < 0.001) return 'p < 0.001';
  if (pValue < 0.01) return `p = ${pValue.toFixed(3)}`;
  return `p = ${pValue.toFixed(2)}`;
};

export const interpretSignificance = (pValue: number): string => {
  if (pValue < 0.001) return 'highly significant';
  if (pValue < 0.01) return 'very significant';
  if (pValue < 0.05) return 'significant';
  if (pValue < 0.1) return 'marginally significant';
  return 'not significant';
};
