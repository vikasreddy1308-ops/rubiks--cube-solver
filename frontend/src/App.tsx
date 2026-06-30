import React, { useState, useEffect, useRef } from 'react';
import CubeCanvas from './components/CubeCanvas';
import Dashboard from './components/Dashboard';
import ColorPicker from './components/ColorPicker';
import { CubeState, SOLVED_STATE, applyMove, isSolved } from './utils/cube-state';
import { Timer, Trophy } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function App() {
  // 1. Core Cube & Algorithm State
  const [cubeState, setCubeState] = useState<CubeState>(SOLVED_STATE);
  const [algorithm, setAlgorithm] = useState<string>('kociemba');
  const [isPainterOpen, setIsPainterOpen] = useState<boolean>(false);
  
  // 2. Solver Playback States
  const [solution, setSolution] = useState<string[] | null>(null);
  const [currentMoveIndex, setCurrentMoveIndex] = useState<number>(-1);
  const [animatingMove, setAnimatingMove] = useState<string | null>(null);
  const [isSolving, setIsSolving] = useState<boolean>(false);
  const [isPlaybackPlaying, setIsPlaybackPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(600); // delay in ms
  const [solveStats, setSolveStats] = useState<{ movesCount: number; timeTakenMs: number } | null>(null);

  // 3. WCA Speedcubing Timer States
  const [timerTime, setTimerTime] = useState<number>(0.0);
  const [timerStatus, setTimerStatus] = useState<'idle' | 'armed' | 'running'>('idle');
  const [timerHistory, setTimerHistory] = useState<{ date: string; time: number }[]>([]);
  
  const timerIntervalRef = useRef<number | null>(null);
  const timerStartRef = useRef<number>(0);
  const spacePressedRef = useRef<boolean>(false);

  // Load solve history from localStorage on startup
  useEffect(() => {
    const saved = localStorage.getItem('rubiks_timer_history');
    if (saved) {
      try {
        setTimerHistory(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse timer history', e);
      }
    }
  }, []);

  // Save history helper
  const saveTimerHistory = (newHistory: { date: string; time: number }[]) => {
    setTimerHistory(newHistory);
    localStorage.setItem('rubiks_timer_history', JSON.stringify(newHistory));
  };

  // Clear history
  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear your solve history?')) {
      saveTimerHistory([]);
    }
  };

  // 4. Timer Mechanics (Spacebar holding)
  const armTimer = () => {
    setTimerStatus('armed');
    setTimerTime(0.0);
  };

  const startTimer = () => {
    setTimerStatus('running');
    timerStartRef.current = performance.now();
    timerIntervalRef.current = window.setInterval(() => {
      setTimerTime((performance.now() - timerStartRef.current) / 1000);
    }, 10) as unknown as number;
  };

  const stopTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    const finalTime = (performance.now() - timerStartRef.current) / 1000;
    setTimerTime(finalTime);
    setTimerStatus('idle');

    // Add to history log
    const solveEntry = {
      date: new Date().toISOString(),
      time: parseFloat(finalTime.toFixed(2))
    };
    saveTimerHistory([...timerHistory, solveEntry]);

    // Celebrate with confetti if solved
    if (isSolved(cubeState)) {
      triggerConfetti();
    }
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#06b6d4', '#8b5cf6', '#ec4899', '#22c55e', '#facc15']
    });
  };

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore key events when color picker modal is active
      if (isPainterOpen) return;

      // SPACEBAR Timer Controls
      if (e.code === 'Space') {
        e.preventDefault();
        
        if (timerStatus === 'running') {
          stopTimer();
          spacePressedRef.current = true; // prevent immediate re-arming
          return;
        }
        
        if (timerStatus === 'idle' && !spacePressedRef.current && !isSolving) {
          armTimer();
          spacePressedRef.current = true;
        }
        return;
      }

      // Any other key stops the timer if it's currently running
      if (timerStatus === 'running') {
        stopTimer();
        return;
      }

      // Keyboard Face turns
      if (timerStatus === 'idle' && !isSolving) {
        const key = e.key.toUpperCase();
        const faceKeys = ['U', 'D', 'L', 'R', 'F', 'B'];
        if (faceKeys.includes(key)) {
          const isPrime = e.shiftKey;
          const move = key + (isPrime ? "'" : "");
          
          // Clear active solutions when making manual moves
          setSolution(null);
          setCurrentMoveIndex(-1);
          setAnimatingMove(null);
          
          setCubeState(prev => applyMove(prev, move));
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        spacePressedRef.current = false;
        
        if (timerStatus === 'armed') {
          startTimer();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerStatus, cubeState, isPainterOpen, isSolving]);

  // 5. Backend Requests: Scramble, Reset, Solve
  const handleScramble = async () => {
    setSolution(null);
    setCurrentMoveIndex(-1);
    setAnimatingMove(null);
    
    try {
      const res = await fetch('/api/scramble', { method: 'POST' });
      if (!res.ok) throw new Error('Scramble request failed');
      const data = await res.json() as { state: CubeState };
      setCubeState(data.state);
    } catch (e) {
      console.warn('Scramble api unavailable, scrambling locally...', e);
      // Local Scramble fallback
      const moves = ['U', "U'", 'U2', 'D', "D'", 'D2', 'L', "L'", 'L2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'B', "B'", 'B2'];
      let localState = SOLVED_STATE;
      let lastFace = '';
      for (let i = 0; i < 20; i++) {
        let move = '';
        do {
          move = moves[Math.floor(Math.random() * moves.length)];
        } while (move[0] === lastFace);
        localState = applyMove(localState, move);
        lastFace = move[0];
      }
      setCubeState(localState);
    }
  };

  const handleReset = () => {
    setCubeState(SOLVED_STATE);
    setSolution(null);
    setCurrentMoveIndex(-1);
    setAnimatingMove(null);
    setIsPlaybackPlaying(false);
    setSolveStats(null);
  };

  const handleSolve = async () => {
    if (isSolved(cubeState)) return;

    setIsSolving(true);
    setSolution(null);
    setCurrentMoveIndex(-1);
    setAnimatingMove(null);
    setIsPlaybackPlaying(false);

    try {
      const res = await fetch('/api/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: cubeState, algorithm })
      });
      
      const data = await res.json() as { 
        success: boolean; 
        solution?: string[]; 
        movesCount?: number; 
        timeTakenMs?: number;
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.message || data.error || 'Solver request failed.');
      }

      if (data.success && data.solution) {
        setSolution(data.solution);
        setSolveStats({
          movesCount: data.movesCount || data.solution.length,
          timeTakenMs: data.timeTakenMs || 0
        });
        
        // Start playback on first move
        if (data.solution.length > 0) {
          setCurrentMoveIndex(0);
          setAnimatingMove(data.solution[0]);
          setIsPlaybackPlaying(true);
        } else {
          triggerConfetti();
        }
      } else {
        alert(data.message || 'Solver could not find a solution.');
      }
    } catch (e: any) {
      alert(e.message || 'Could not connect to solver API. Make sure backend is running.');
    } finally {
      setIsSolving(false);
    }
  };

  // 6. Solution Playback Logic Engine
  const handleAnimationComplete = () => {
    if (!solution || currentMoveIndex < 0) return;

    // Apply the completed move locally to cube state representation
    const completedMove = solution[currentMoveIndex];
    const nextState = applyMove(cubeState, completedMove);
    setCubeState(nextState);

    // If playback is playing, trigger the next move
    if (isPlaybackPlaying) {
      const nextIndex = currentMoveIndex + 1;
      if (nextIndex < solution.length) {
        setCurrentMoveIndex(nextIndex);
        setAnimatingMove(solution[nextIndex]);
      } else {
        // Playback finished!
        setIsPlaybackPlaying(false);
        setAnimatingMove(null);
        triggerConfetti();
      }
    } else {
      // Stopped/paused
      setAnimatingMove(null);
    }
  };

  // Playback Step controls (Step back/forward)
  const handlePlaybackStep = (direction: number) => {
    if (!solution) return;

    if (direction === 1) {
      // Step Forward
      const nextIndex = currentMoveIndex + 1;
      if (nextIndex < solution.length) {
        setCurrentMoveIndex(nextIndex);
        setAnimatingMove(solution[nextIndex]);
      }
    } else if (direction === -1) {
      // Step Backward (Undo last move by applying its inverse)
      if (currentMoveIndex >= 0) {
        const lastMove = solution[currentMoveIndex];
        const isPrime = lastMove.endsWith("'");
        const isDouble = lastMove.endsWith('2');
        const inverseMove = lastMove[0] + (isDouble ? '2' : isPrime ? '' : "'");
        
        // Apply inverse move to 3D cube locally
        setCubeState(prev => applyMove(prev, inverseMove));
        
        setCurrentMoveIndex(prev => prev - 1);
        setAnimatingMove(null);
      }
    }
  };

  // Trigger move when playing state gets unpaused
  useEffect(() => {
    if (isPlaybackPlaying && !animatingMove && solution) {
      const nextIndex = currentMoveIndex === -1 ? 0 : currentMoveIndex;
      if (nextIndex < solution.length) {
        setCurrentMoveIndex(nextIndex);
        setAnimatingMove(solution[nextIndex]);
      }
    }
  }, [isPlaybackPlaying]);

  return (
    <div className="app-container">
      {/* 3D Viewport Area */}
      <CubeCanvas
        cubeState={cubeState}
        animatingMove={animatingMove}
        onAnimationComplete={handleAnimationComplete}
        playbackSpeed={playbackSpeed}
      />

      {/* Speedcube WCA Timer HUD */}
      <div className="timer-overlay">
        <div className={`timer-card glass-panel ${timerStatus === 'armed' ? 'animate-pulse-cyan' : ''}`}>
          <div 
            className="timer-time" 
            style={{ 
              color: timerStatus === 'armed' 
                ? 'var(--accent-cyan)' 
                : timerStatus === 'running' 
                  ? 'var(--text-primary)' 
                  : 'var(--text-secondary)' 
            }}
          >
            {timerTime.toFixed(2)}s
          </div>
          <div className="timer-label">
            {timerStatus === 'idle' ? 'Spacebar Timer' : timerStatus === 'armed' ? 'Release Space' : 'Solving Cube'}
          </div>
        </div>
      </div>

      {/* Control Panel Dashboard */}
      <Dashboard
        cubeState={cubeState}
        algorithm={algorithm}
        setAlgorithm={setAlgorithm}
        onScramble={handleScramble}
        onReset={handleReset}
        onOpenPainter={() => setIsPainterOpen(true)}
        onSolve={handleSolve}
        
        solution={solution}
        currentMoveIndex={currentMoveIndex}
        isSolving={isSolving}
        isPlaybackPlaying={isPlaybackPlaying}
        setIsPlaybackPlaying={setIsPlaybackPlaying}
        onPlaybackStep={handlePlaybackStep}
        playbackSpeed={playbackSpeed}
        setPlaybackSpeed={setPlaybackSpeed}
        solveStats={solveStats}
        
        timerHistory={timerHistory}
        onClearHistory={handleClearHistory}
      />

      {/* Color Paint Modal */}
      {isPainterOpen && (
        <ColorPicker
          initialState={cubeState}
          onApply={setCubeState}
          onClose={() => setIsPainterOpen(false)}
        />
      )}
    </div>
  );
}
