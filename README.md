# 3D Rubik's Cube Solver Web Application

A full-stack, production-ready web application that visualizes and solves a 3x3 Rubik's Cube. The project is built using a modern TypeScript stack, featuring a React + Three.js frontend and a Node.js + Express backend solver engine.

---

## Architecture Overview

```mermaid
graph TD
    A[React Client] -->|1. Render 3D Cube| B[Three.js Viewport]
    A -->|2. Send Scrambled State| C[Express API Server]
    C -->|3. Run Search Algorithm| D[IDDFS Solver Engine]
    C -->|4. Run Kociemba Algorithm| E[Kociemba Solver Engine]
    D -->|5. Return Moves Solution| A
    E -->|5. Return Moves Solution| A
```

---

## Technical Specifications

### 1. Cube Representation

The cube is modeled mathematically using a facelet-based state representation. The 3D Rubik's Cube consists of **6 faces**, each containing **9 sticker positions** (represented as a 3x3 grid).

```
        +------------+
        | U0  U1  U2 |
        | U3  U4  U5 |
        | U6  U7  U8 |
        +------------+
+------------+------------+------------+------------+
| L0  L1  L2 | F0  F1  F2 | R0  R1  R2 | B0  B1  B2 |
| L3  L4  L5 | F3  F4  F5 | R3  R4  R5 | B3  B4  B5 |
| L6  L7  L8 | F6  F7  F8 | R6  R7  R8 | B6  B7  B8 |
+------------+------------+------------+------------+
        | D0  D1  D2 |
        | D3  D4  D5 |
        | D6  D7  D8 |
        +------------+
```

*   **Faces Key:**
    *   `U`: Up (White)
    *   `D`: Down (Yellow)
    *   `L`: Left (Orange)
    *   `R`: Right (Red)
    *   `F`: Front (Green)
    *   `B`: Back (Blue)
*   **State Structure (TypeScript):**
    ```typescript
    export interface CubeState {
      U: string[]; // 9 elements
      D: string[]; // 9 elements
      L: string[]; // 9 elements
      R: string[]; // 9 elements
      F: string[]; // 9 elements
      B: string[]; // 9 elements
    }
    ```
*   **Solved State:** Each face array is filled entirely with a single, uniform color indicator matching its center tile (index 4).

---

### 2. Solver Algorithms

#### Iterative Deepening Depth-First Search (IDDFS)
IDDFS combines the space-efficiency of Depth-First Search (DFS) with the optimality of Breadth-First Search (BFS).
*   **Concept:** It performs a depth-limited DFS repeatedly, increasing the depth limit by 1 each time.
*   **Optimality:** It is guaranteed to find the shortest (optimal) solution sequence from the start state.
*   **Pruning:** To optimize the search space, the solver prunes moves that turn the same face consecutively (e.g., performing `U` then `U'`).
*   **Limit:** Excellent for short scrambles (up to 7 moves). Beyond depth 7, the search tree becomes too large for standard computational limits.

#### Kociemba's Two-Phase Solver (Placeholder & Integration)
For deeper scrambles, Herbert Kociemba's Two-Phase algorithm is designed into the server.
*   **Phase 1:** Solves the orientation of all corners and edges, reducing the state space to a subgroup $G_1$ where only specific moves are allowed (`U, D, R2, L2, F2, B2`).
*   **Phase 2:** Solves the remaining permutation of pieces within $G_1$.
*   **Performance:** Can solve any valid cube state in 20–22 moves or fewer in milliseconds.

---

### 3. Time & Space Complexity

| Algorithm | Time Complexity | Space Complexity | Optimality |
| :--- | :--- | :--- | :--- |
| **BFS** | $O(b^d)$ | $O(b^d)$ | Yes (Optimal) |
| **IDDFS** | $O(b^d)$ | $O(d)$ | Yes (Optimal) |
| **Kociemba** | $O(\text{milliseconds})$ | $O(\text{tables size} \approx 5\text{MB})$ | Near-Optimal ($\le 22$ moves) |

*Where $b \approx 18$ (branching factor of valid moves) and $d$ is the depth of the solution.*

---

## Installation & Setup

### Prerequisites
*   [Node.js](https://nodejs.org/) (v16.0 or higher)
*   `npm` or `yarn`

### 1. Backend Setup
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   The backend API will run on `http://localhost:5000`.

### 2. Frontend Setup
1. Navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the Vite development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser to view the application.
