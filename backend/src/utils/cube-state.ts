/**
 * Rubik's Cube State Representation and Move Engine
 * 
 * The cube is represented as an object with 6 faces (U, D, L, R, F, B).
 * Each face is a 9-element string array of colors/symbols.
 * 
 * Layout mapping (looking at the face directly):
 * [0] [1] [2]  <- Top Row
 * [3] [4] [5]  <- Middle Row
 * [6] [7] [8]  <- Bottom Row
 */

export interface CubeState {
  U: string[]; // Up (White)
  D: string[]; // Down (Yellow)
  L: string[]; // Left (Orange)
  R: string[]; // Right (Red)
  F: string[]; // Front (Green)
  B: string[]; // Back (Blue)
}

// Initial solved state reference
export const SOLVED_STATE: CubeState = {
  U: Array(9).fill('W'),
  D: Array(9).fill('Y'),
  L: Array(9).fill('O'),
  R: Array(9).fill('R'),
  F: Array(9).fill('G'),
  B: Array(9).fill('B')
};

/**
 * Checks if a given CubeState is solved.
 * A cube is solved if all 9 facelets on each face share the same color
 * as the center facelet (index 4) of that face.
 */
export function isSolved(state: CubeState): boolean {
  const faces: (keyof CubeState)[] = ['U', 'D', 'L', 'R', 'F', 'B'];
  for (const f of faces) {
    const center = state[f][4];
    if (state[f].some(val => val !== center)) {
      return false;
    }
  }
  return true;
}

/**
 * Serializes the CubeState into a 54-character string.
 * Order: U, D, L, R, F, B (standard serialization format)
 */
export function serializeState(state: CubeState): string {
  return [
    ...state.U,
    ...state.D,
    ...state.L,
    ...state.R,
    ...state.F,
    ...state.B
  ].join('');
}

/**
 * Deserializes a 54-character string back into a CubeState object.
 */
export function deserializeState(serialized: string): CubeState {
  if (serialized.length !== 54) {
    throw new Error('Invalid serialized state length. Must be exactly 54 characters.');
  }
  return {
    U: serialized.slice(0, 9).split(''),
    D: serialized.slice(9, 18).split(''),
    L: serialized.slice(18, 27).split(''),
    R: serialized.slice(27, 36).split(''),
    F: serialized.slice(36, 45).split(''),
    B: serialized.slice(45, 54).split('')
  };
}

/**
 * Validates if the cube state is theoretically solvable by verifying color counts.
 * Every valid Rubik's Cube state must have exactly 9 facelets of each of the 6 colors.
 */
export function isValidState(state: CubeState): boolean {
  const counts: Record<string, number> = {};
  const faces: (keyof CubeState)[] = ['U', 'D', 'L', 'R', 'F', 'B'];
  
  for (const f of faces) {
    for (const val of state[f]) {
      counts[val] = (counts[val] || 0) + 1;
    }
  }
  
  const values = Object.values(counts);
  if (values.length !== 6) return false;
  return values.every(count => count === 9);
}

// Rotates a 3x3 face clockwise
function rotateFaceCW(face: string[]): string[] {
  return [
    face[6], face[3], face[0],
    face[7], face[4], face[1],
    face[8], face[5], face[2]
  ];
}

/**
 * Applies a basic clockwise move (U, D, L, R, F, B) to a CubeState.
 * Returns a new deep-copied CubeState.
 */
export function applyBaseMove(state: CubeState, move: string): CubeState {
  const next: CubeState = {
    U: [...state.U],
    D: [...state.D],
    L: [...state.L],
    R: [...state.R],
    F: [...state.F],
    B: [...state.B]
  };

  switch (move) {
    case 'U': {
      next.U = rotateFaceCW(state.U);
      const temp = state.L.slice(0, 3);
      next.L[0] = state.F[0]; next.L[1] = state.F[1]; next.L[2] = state.F[2];
      next.F[0] = state.R[0]; next.F[1] = state.R[1]; next.F[2] = state.R[2];
      next.R[0] = state.B[0]; next.R[1] = state.B[1]; next.R[2] = state.B[2];
      next.B[0] = temp[0];    next.B[1] = temp[1];    next.B[2] = temp[2];
      break;
    }
    case 'D': {
      next.D = rotateFaceCW(state.D);
      const temp = state.L.slice(6, 9);
      next.L[6] = state.B[6]; next.L[7] = state.B[7]; next.L[8] = state.B[8];
      next.B[6] = state.R[6]; next.B[7] = state.R[7]; next.B[8] = state.R[8];
      next.R[6] = state.F[6]; next.R[7] = state.F[7]; next.R[8] = state.F[8];
      next.F[6] = temp[0];    next.F[7] = temp[1];    next.F[8] = temp[2];
      break;
    }
    case 'L': {
      next.L = rotateFaceCW(state.L);
      const temp = [state.U[0], state.U[3], state.U[6]];
      // U column 0,3,6 gets B column 8,5,2 (inverting due to back orientation)
      next.U[0] = state.B[8]; next.U[3] = state.B[5]; next.U[6] = state.B[2];
      // B column 8,5,2 gets D column 0,3,6
      next.B[8] = state.D[0]; next.B[5] = state.D[3]; next.B[2] = state.D[6];
      // D column 0,3,6 gets F column 0,3,6
      next.D[0] = state.F[0]; next.D[3] = state.F[3]; next.D[6] = state.F[6];
      // F column 0,3,6 gets U column 0,3,6
      next.F[0] = temp[0];    next.F[3] = temp[1];    next.F[6] = temp[2];
      break;
    }
    case 'R': {
      next.R = rotateFaceCW(state.R);
      const temp = [state.U[2], state.U[5], state.U[8]];
      // U column 2,5,8 gets F column 2,5,8
      next.U[2] = state.F[2]; next.U[5] = state.F[5]; next.U[8] = state.F[8];
      // F column 2,5,8 gets D column 2,5,8
      next.F[2] = state.D[2]; next.F[5] = state.D[5]; next.F[8] = state.D[8];
      // D column 2,5,8 gets B column 6,3,0
      next.D[2] = state.B[6]; next.D[5] = state.B[3]; next.D[8] = state.B[0];
      // B column 6,3,0 gets U column 2,5,8
      next.B[6] = temp[0];    next.B[3] = temp[1];    next.B[0] = temp[2];
      break;
    }
    case 'F': {
      next.F = rotateFaceCW(state.F);
      const temp = [state.U[6], state.U[7], state.U[8]];
      // U bottom row gets L right column (inverted index order)
      next.U[6] = state.L[8]; next.U[7] = state.L[5]; next.U[8] = state.L[2];
      // L right column gets D top row
      next.L[2] = state.D[0]; next.L[5] = state.D[1]; next.L[8] = state.D[2];
      // D top row gets R left column (inverted index order)
      next.D[0] = state.R[6]; next.D[1] = state.R[3]; next.D[2] = state.R[0];
      // R left column gets U bottom row
      next.R[0] = temp[0];    next.R[3] = temp[1];    next.R[6] = temp[2];
      break;
    }
    case 'B': {
      next.B = rotateFaceCW(state.B);
      const temp = [state.U[0], state.U[1], state.U[2]];
      // U top row gets R right column
      next.U[0] = state.R[2]; next.U[1] = state.R[5]; next.U[2] = state.R[8];
      // R right column gets D bottom row (inverted index order)
      next.R[2] = state.D[8]; next.R[5] = state.D[7]; next.R[8] = state.D[6];
      // D bottom row gets L left column
      next.D[6] = state.L[0]; next.D[7] = state.L[3]; next.D[8] = state.L[6];
      // L left column gets U top row (inverted index order)
      next.L[0] = temp[2];    next.L[3] = temp[1];    next.L[6] = temp[0];
      break;
    }
    default:
      throw new Error(`Invalid base move: ${move}`);
  }

  return next;
}

/**
 * Applies any standard WCA move (e.g. U, U', U2) to a CubeState.
 * Supports: U, D, L, R, F, B, U', D', L', R', F', B', U2, D2, L2, R2, F2, B2
 */
export function applyMove(state: CubeState, move: string): CubeState {
  const isPrime = move.endsWith("'");
  const isDouble = move.endsWith('2');
  const base = move[0];
  
  const turns = isDouble ? 2 : isPrime ? 3 : 1;
  let next = state;
  for (let i = 0; i < turns; i++) {
    next = applyBaseMove(next, base);
  }
  return next;
}
