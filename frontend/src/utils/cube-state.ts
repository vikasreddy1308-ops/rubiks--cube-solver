/**
 * Replicated Rubik's Cube State Logic for Client-Side Use
 */

export interface CubeState {
  U: string[]; // Up (White)
  D: string[]; // Down (Yellow)
  L: string[]; // Left (Orange)
  R: string[]; // Right (Red)
  F: string[]; // Front (Green)
  B: string[]; // Back (Blue)
}

export const SOLVED_STATE: CubeState = {
  U: Array(9).fill('W'),
  D: Array(9).fill('Y'),
  L: Array(9).fill('O'),
  R: Array(9).fill('R'),
  F: Array(9).fill('G'),
  B: Array(9).fill('B')
};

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

function rotateFaceCW(face: string[]): string[] {
  return [
    face[6], face[3], face[0],
    face[7], face[4], face[1],
    face[8], face[5], face[2]
  ];
}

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
      next.U[0] = state.B[8]; next.U[3] = state.B[5]; next.U[6] = state.B[2];
      next.B[8] = state.D[0]; next.B[5] = state.D[3]; next.B[2] = state.D[6];
      next.D[0] = state.F[0]; next.D[3] = state.F[3]; next.D[6] = state.F[6];
      next.F[0] = temp[0];    next.F[3] = temp[1];    next.F[6] = temp[2];
      break;
    }
    case 'R': {
      next.R = rotateFaceCW(state.R);
      const temp = [state.U[2], state.U[5], state.U[8]];
      next.U[2] = state.F[2]; next.U[5] = state.F[5]; next.U[8] = state.F[8];
      next.F[2] = state.D[2]; next.F[5] = state.D[5]; next.F[8] = state.D[8];
      next.D[2] = state.B[6]; next.D[5] = state.B[3]; next.D[8] = state.B[0];
      next.B[6] = temp[0];    next.B[3] = temp[1];    next.B[0] = temp[2];
      break;
    }
    case 'F': {
      next.F = rotateFaceCW(state.F);
      const temp = [state.U[6], state.U[7], state.U[8]];
      next.U[6] = state.L[8]; next.U[7] = state.L[5]; next.U[8] = state.L[2];
      next.L[2] = state.D[0]; next.L[5] = state.D[1]; next.L[8] = state.D[2];
      next.D[0] = state.R[6]; next.D[1] = state.R[3]; next.D[2] = state.R[0];
      next.R[0] = temp[0];    next.R[3] = temp[1];    next.R[6] = temp[2];
      break;
    }
    case 'B': {
      next.B = rotateFaceCW(state.B);
      const temp = [state.U[0], state.U[1], state.U[2]];
      next.U[0] = state.R[2]; next.U[1] = state.R[5]; next.U[2] = state.R[8];
      next.R[2] = state.D[8]; next.R[5] = state.D[7]; next.R[8] = state.D[6];
      next.D[6] = state.L[0]; next.D[7] = state.L[3]; next.D[8] = state.L[6];
      next.L[0] = temp[2];    next.L[3] = temp[1];    next.L[6] = temp[0];
      break;
    }
    default:
      throw new Error(`Invalid base move: ${move}`);
  }

  return next;
}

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
