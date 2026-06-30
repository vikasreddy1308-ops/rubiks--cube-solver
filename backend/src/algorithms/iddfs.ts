import { CubeState, isSolved, applyMove } from '../utils/cube-state';

interface SolverResult {
  solution: string[];
  movesCount: number;
  timeTakenMs: number;
}

/**
 * IDDFS (Iterative Deepening Depth-First Search) Solver Engine.
 * 
 * IDDFS is optimal (finds shortest paths) and memory-efficient (space complexity is O(d)).
 * It iteratively searches deeper levels of the search tree.
 * 
 * We prune moves on the same face consecutively (e.g. U then U') to optimize performance.
 */
export function solveIDDFS(startState: CubeState, maxDepth = 7): SolverResult | null {
  const startTime = performance.now();

  for (let depth = 0; depth <= maxDepth; depth++) {
    const path: string[] = [];
    if (dfs(startState, depth, path, null)) {
      const endTime = performance.now();
      return {
        solution: path,
        movesCount: path.length,
        timeTakenMs: Math.round(endTime - startTime)
      };
    }
  }

  return null; // No solution found within max depth
}

/**
 * Depth-First Search with depth limit.
 */
function dfs(
  state: CubeState,
  limit: number,
  path: string[],
  lastFace: string | null
): boolean {
  // Base Cases
  if (isSolved(state)) {
    return true;
  }
  if (limit === 0) {
    return false;
  }

  // Branching: 18 standard WCA moves
  const moves = [
    'U', "U'", 'U2',
    'D', "D'", 'D2',
    'L', "L'", 'L2',
    'R', "R'", 'R2',
    'F', "F'", 'F2',
    'B', "B'", 'B2'
  ];

  for (const move of moves) {
    const face = move[0];
    
    // Pruning: Do not turn the same face twice consecutively
    if (face === lastFace) {
      continue;
    }

    const nextState = applyMove(state, move);
    path.push(move);
    
    if (dfs(nextState, limit - 1, path, face)) {
      return true;
    }
    
    path.pop(); // Backtrack
  }

  return false;
}
