import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { CubeState, isSolved, isValidState, SOLVED_STATE, applyMove } from './utils/cube-state';
import { solveIDDFS } from './algorithms/iddfs';
import { solveKociemba, initKociembaSolver } from './algorithms/kociemba';

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for all routes (to allow requests from our Vite frontend)
app.use(cors());

// Parse incoming request bodies as JSON
app.use(bodyParser.json());

// Initialize Kociemba pruning tables in a non-blocking background thread on startup
try {
  initKociembaSolver();
} catch (e) {
  console.warn('Failed to pre-initialize Kociemba solver. It will initialize on the first request.', e);
}

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

/**
 * Solve Endpoint
 * POST /api/solve
 * 
 * Body parameters:
 * - state: CubeState (required)
 * - algorithm: 'iddfs' | 'kociemba' (default: 'iddfs')
 */
app.post('/api/solve', (req, res) => {
  const { state, algorithm = 'iddfs' } = req.body as { state: CubeState; algorithm: string };

  if (!state || !state.U || !state.D || !state.L || !state.R || !state.F || !state.B) {
    return res.status(400).json({ error: 'Invalid Rubik\'s Cube state provided.' });
  }

  // 1. Check color count validity (each color must have exactly 9 tiles)
  if (!isValidState(state)) {
    return res.status(400).json({ 
      error: 'The entered cube state is invalid. Ensure you painted exactly 9 tiles of each color.' 
    });
  }

  // 2. If it is already solved, return an empty moves list
  if (isSolved(state)) {
    return res.json({
      success: true,
      solution: [],
      movesCount: 0,
      timeTakenMs: 0,
      algorithm,
      message: 'The cube is already solved!'
    });
  }

  // 3. Solve using the requested algorithm
  if (algorithm === 'iddfs') {
    const result = solveIDDFS(state, 7); // Limit IDDFS to depth 7 for CPU safety
    
    if (result) {
      return res.json({
        success: true,
        ...result,
        algorithm
      });
    } else {
      return res.status(202).json({
        success: false,
        error: 'IDDFS search limit exceeded.',
        message: 'The cube is scrambled too deep for IDDFS (max depth 7). Please use the Kociemba algorithm for deep scrambles.'
      });
    }
  } else if (algorithm === 'kociemba') {
    const result = solveKociemba(state);
    
    if (result) {
      return res.json({
        success: true,
        ...result,
        algorithm
      });
    } else {
      return res.status(500).json({
        error: 'Kociemba solver failed.',
        message: 'Ensure the cube is in a physically valid state (solvable orientation/permutation).'
      });
    }
  } else {
    return res.status(400).json({ error: `Unknown algorithm requested: ${algorithm}` });
  }
});

/**
 * Generate Scramble Endpoint
 * POST /api/scramble
 * 
 * Generates a random sequence of moves and applies them to a solved cube,
 * returning the sequence and final state.
 */
app.post('/api/scramble', (req, res) => {
  const moves = ['U', "U'", 'U2', 'D', "D'", 'D2', 'L', "L'", 'L2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'B', "B'", 'B2'];
  const scrambleLength = 20;
  const scrambleMoves: string[] = [];
  let lastFace = '';

  for (let i = 0; i < scrambleLength; i++) {
    let move = '';
    do {
      move = moves[Math.floor(Math.random() * moves.length)];
    } while (move[0] === lastFace); // Avoid turning the same face consecutively
    
    scrambleMoves.push(move);
    lastFace = move[0];
  }

  // Apply scramble to a solved state
  let scrambledState = SOLVED_STATE;
  for (const move of scrambleMoves) {
    scrambledState = applyMove(scrambledState, move);
  }

  res.json({
    scramble: scrambleMoves.join(' '),
    scrambleArray: scrambleMoves,
    state: scrambledState
  });
});

app.listen(PORT, () => {
  console.log(`Rubik's Cube Solver Server is running on port ${PORT}`);
});
