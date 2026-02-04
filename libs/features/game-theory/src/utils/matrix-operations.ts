/**
 * Matrix Operations Utility
 * Pure functions for matrix computations
 * Follows Single Responsibility Principle
 */

export type Matrix = number[][];
export type Vector = number[];

/**
 * Creates an m x n matrix filled with a value
 */
export function createMatrix(rows: number, cols: number, fill: number = 0): Matrix {
  return Array.from({ length: rows }, () => Array(cols).fill(fill));
}

/**
 * Transposes a matrix
 */
export function transpose(matrix: Matrix): Matrix {
  if (matrix.length === 0) return [];
  const rows = matrix.length;
  const cols = matrix[0].length;
  const result = createMatrix(cols, rows);

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      result[j][i] = matrix[i][j];
    }
  }
  return result;
}

/**
 * Matrix multiplication
 */
export function multiply(a: Matrix, b: Matrix): Matrix {
  const aRows = a.length;
  const aCols = a[0].length;
  const bCols = b[0].length;

  if (aCols !== b.length) {
    throw new Error('Matrix dimensions incompatible for multiplication');
  }

  const result = createMatrix(aRows, bCols);

  for (let i = 0; i < aRows; i++) {
    for (let j = 0; j < bCols; j++) {
      let sum = 0;
      for (let k = 0; k < aCols; k++) {
        sum += a[i][k] * b[k][j];
      }
      result[i][j] = sum;
    }
  }
  return result;
}

/**
 * Vector dot product
 */
export function dotProduct(a: Vector, b: Vector): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have same length for dot product');
  }
  return a.reduce((sum, val, i) => sum + val * b[i], 0);
}

/**
 * Matrix-vector multiplication
 */
export function matrixVectorMultiply(matrix: Matrix, vector: Vector): Vector {
  return matrix.map(row => dotProduct(row, vector));
}

/**
 * Computes the expected payoff given mixed strategies
 */
export function computeExpectedPayoff(
  payoffMatrix: Matrix,
  rowProbabilities: Vector,
  colProbabilities: Vector
): number {
  let expected = 0;
  for (let i = 0; i < payoffMatrix.length; i++) {
    for (let j = 0; j < payoffMatrix[0].length; j++) {
      expected += rowProbabilities[i] * colProbabilities[j] * payoffMatrix[i][j];
    }
  }
  return expected;
}

/**
 * Finds the maximum element in each row
 */
export function rowMaxima(matrix: Matrix): { values: number[]; indices: number[] } {
  const values: number[] = [];
  const indices: number[] = [];

  for (const row of matrix) {
    let maxVal = -Infinity;
    let maxIdx = 0;
    for (let j = 0; j < row.length; j++) {
      if (row[j] > maxVal) {
        maxVal = row[j];
        maxIdx = j;
      }
    }
    values.push(maxVal);
    indices.push(maxIdx);
  }

  return { values, indices };
}

/**
 * Finds the maximum element in each column
 */
export function colMaxima(matrix: Matrix): { values: number[]; indices: number[] } {
  const transposed = transpose(matrix);
  return rowMaxima(transposed);
}

/**
 * Checks if a matrix is zero-sum (within tolerance)
 */
export function isZeroSum(
  rowPayoffs: Matrix,
  colPayoffs: Matrix,
  tolerance: number = 1e-10
): boolean {
  for (let i = 0; i < rowPayoffs.length; i++) {
    for (let j = 0; j < rowPayoffs[0].length; j++) {
      if (Math.abs(rowPayoffs[i][j] + colPayoffs[i][j]) > tolerance) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Normalizes a vector to sum to 1 (probability distribution)
 */
export function normalizeProbabilities(vector: Vector): Vector {
  const sum = vector.reduce((a, b) => a + b, 0);
  if (sum === 0) {
    // Uniform distribution if all zeros
    return vector.map(() => 1 / vector.length);
  }
  return vector.map(v => v / sum);
}

/**
 * Checks if a vector is a valid probability distribution
 */
export function isValidProbabilityDistribution(
  vector: Vector,
  tolerance: number = 1e-10
): boolean {
  const sum = vector.reduce((a, b) => a + b, 0);
  const allNonNegative = vector.every(v => v >= -tolerance);
  return allNonNegative && Math.abs(sum - 1) <= tolerance;
}

/**
 * Finds dominated strategies
 * A strategy is dominated if there exists another strategy that always yields higher payoff
 */
export function findDominatedStrategies(payoffMatrix: Matrix): number[] {
  const dominated: number[] = [];
  const n = payoffMatrix.length;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;

      // Check if strategy j dominates strategy i
      let dominates = true;
      for (let k = 0; k < payoffMatrix[0].length; k++) {
        if (payoffMatrix[j][k] <= payoffMatrix[i][k]) {
          dominates = false;
          break;
        }
      }

      if (dominates && !dominated.includes(i)) {
        dominated.push(i);
      }
    }
  }

  return dominated;
}

/**
 * Removes dominated strategies from a matrix
 */
export function eliminateDominatedStrategies(
  rowPayoffs: Matrix,
  colPayoffs: Matrix
): {
  reducedRowPayoffs: Matrix;
  reducedColPayoffs: Matrix;
  eliminatedRows: number[];
  eliminatedCols: number[];
} {
  const dominatedRows = findDominatedStrategies(rowPayoffs);
  const colPayoffsTransposed = transpose(colPayoffs);
  const dominatedCols = findDominatedStrategies(colPayoffsTransposed);

  const reducedRowPayoffs = rowPayoffs
    .filter((_, i) => !dominatedRows.includes(i))
    .map(row => row.filter((_, j) => !dominatedCols.includes(j)));

  const reducedColPayoffs = colPayoffs
    .filter((_, i) => !dominatedRows.includes(i))
    .map(row => row.filter((_, j) => !dominatedCols.includes(j)));

  return {
    reducedRowPayoffs,
    reducedColPayoffs,
    eliminatedRows: dominatedRows,
    eliminatedCols: dominatedCols,
  };
}
