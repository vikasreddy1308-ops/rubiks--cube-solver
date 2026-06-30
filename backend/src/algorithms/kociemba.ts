import { CubeState } from '../utils/cube-state';

// Since cubejs is compiled from CoffeeScript and uses CommonJS, 
// we import it dynamically or require it to avoid TypeScript compile-time issues.
const Cube = require('cubejs');

interface SolverResult {
  solution: string[];
  movesCount: number;
  timeTakenMs: number;
}

let isSolverInitialized = false;

/**
 * Initializes the Kociemba Solver tables.
 * This takes about 1-2 seconds on startup to build the pruning tables.
 */
export function initKociembaSolver() {
  if (!isSolverInitialized) {
    console.log('Initializing Kociemba two-phase solver pruning tables...');
    Cube.initSolver();
    isSolverInitialized = true;
    console.log('Kociemba solver initialized successfully.');
  }
}

/**
 * Maps our CubeState structure to Kociemba string format (URFDLB).
 * Kociemba representation expects a 54-character string of letters (U, R, F, D, L, B)
 * indicating which face center each tile belongs to.
 */
export function toKociembaString(state: CubeState): string {
  // Find which color represents which face based on the centers (index 4)
  const colorToFace = new Map<string, string>();
  colorToFace.set(state.U[4], 'U');
  colorToFace.set(state.R[4], 'R');
  colorToFace.set(state.F[4], 'F');
  colorToFace.set(state.D[4], 'D');
  colorToFace.set(state.L[4], 'L');
  colorToFace.set(state.B[4], 'B');

  const mapFace = (face: string[]) => 
    face.map(color => colorToFace.get(color) || 'U').join('');

  // Kociemba format order: Up, Right, Front, Down, Left, Back
  return (
    mapFace(state.U) +
    mapFace(state.R) +
    mapFace(state.F) +
    mapFace(state.D) +
    mapFace(state.L) +
    mapFace(state.B)
  );
}

/**
 * Solves a Rubik's Cube state using Kociemba's Two-Phase Algorithm.
 * Returns a near-optimal solution of 22 moves or less in milliseconds.
 */
export function solveKociemba(state: CubeState): SolverResult | null {
  const startTime = performance.now();
  
  try {
    // Ensure solver tables are initialized
    initKociembaSolver();

    const kociembaStr = toKociembaString(state);
    
    // Create a new Cube instance representing the current state
    const cube = Cube.fromString(kociembaStr);
    
    // Solve the cube
    const solutionStr: string = cube.solve();
    
    const endTime = performance.now();
    const timeTakenMs = Math.round(endTime - startTime);

    if (!solutionStr) {
      return {
        solution: [],
        movesCount: 0,
        timeTakenMs
      };
    }

    const solution = solutionStr.trim().split(/\s+/);
    
    return {
      solution,
      movesCount: solution.length,
      timeTakenMs
    };
  } catch (error) {
    console.error('Kociemba solve failed:', error);
    return null;
  }
}
