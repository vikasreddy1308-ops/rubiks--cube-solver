import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Shuffle, RotateCcw, Paintbrush, Cpu, History, HelpCircle } from 'lucide-react';
import { CubeState, isSolved } from '../utils/cube-state';

interface DashboardProps {
  cubeState: CubeState;
  algorithm: string;
  setAlgorithm: (alg: string) => void;
  onScramble: () => void;
  onReset: () => void;
  onOpenPainter: () => void;
  onSolve: () => void;
  
  // Solver playback stats
  solution: string[] | null;
  currentMoveIndex: number;
  isSolving: boolean;
  isPlaybackPlaying: boolean;
  setIsPlaybackPlaying: (playing: boolean) => void;
  onPlaybackStep: (direction: number) => void;
  playbackSpeed: number;
  setPlaybackSpeed: (speed: number) => void;
  solveStats: { movesCount: number; timeTakenMs: number } | null;

  // Speedcube timer stats
  timerHistory: { date: string; time: number }[];
  onClearHistory: () => void;
}

export default function Dashboard({
  cubeState,
  algorithm,
  setAlgorithm,
  onScramble,
  onReset,
  onOpenPainter,
  onSolve,
  
  solution,
  currentMoveIndex,
  isSolving,
  isPlaybackPlaying,
  setIsPlaybackPlaying,
  onPlaybackStep,
  playbackSpeed,
  setPlaybackSpeed,
  solveStats,
  
  timerHistory,
  onClearHistory
}: DashboardProps) {
  
  // Speedcube Averages calculator helpers
  const getBestTime = () => {
    if (timerHistory.length === 0) return '-';
    return Math.min(...timerHistory.map(h => h.time)).toFixed(2) + 's';
  };

  const getAverage = (n: number) => {
    if (timerHistory.length < n) return '-';
    const recent = timerHistory.slice(-n).map(h => h.time);
    const sum = recent.reduce((sum, val) => sum + val, 0);
    return (sum / n).toFixed(2) + 's';
  };

  const solved = isSolved(cubeState);

  return (
    <aside className="sidebar-panel">
      {/* App Branding */}
      <div style={{ padding: '24px 24px 0 24px' }}>
        <h1>Rubik's 3D Solver</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          State-of-the-art interactive simulator, visualizer, and solver engine.
        </p>
      </div>

      <div className="dashboard-content">
        
        {/* Cube Control Panel */}
        <section className="glass-panel">
          <h2 className="section-title">
            <Shuffle size={16} /> Cube Controls
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <button className="btn" onClick={onScramble} disabled={isSolving}>
              <Shuffle size={15} /> Scramble (20)
            </button>
            <button className="btn" onClick={onReset} disabled={isSolving}>
              <RotateCcw size={15} /> Reset Cube
            </button>
          </div>
          <button className="btn btn-accent" style={{ width: '100%' }} onClick={onOpenPainter} disabled={isSolving}>
            <Paintbrush size={15} /> Manual State Painter
          </button>
        </section>

        {/* Solver Engine Selector & Actions */}
        <section className="glass-panel">
          <h2 className="section-title">
            <Cpu size={16} /> Solver Engine
          </h2>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
              Select Algorithm:
            </label>
            <select 
              className="select-input"
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value)}
              disabled={isSolving}
            >
              <option value="iddfs">IDDFS (Optimal, Short Scrambles &le; 7 moves)</option>
              <option value="kociemba">Kociemba Two-Phase (Fast, Any Scramble)</option>
            </select>
          </div>

          <button 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '12px 24px' }} 
            onClick={onSolve}
            disabled={isSolving || solved}
          >
            {isSolving ? 'Solving State...' : solved ? 'Cube Already Solved' : 'Calculate Solution'}
          </button>
        </section>

        {/* Solver Result playback details */}
        {solution && (
          <section className="glass-panel" style={{ borderLeft: '3px solid var(--accent-cyan)' }}>
            <h2 className="section-title" style={{ color: 'var(--accent-cyan)' }}>
              Solution Output
            </h2>
            
            {solveStats && (
              <div style={{ display: 'flex', gap: '20px', fontSize: '0.85rem', marginBottom: '12px', color: 'var(--text-secondary)' }}>
                <div>Moves Count: <strong style={{ color: 'var(--text-primary)' }}>{solveStats.movesCount}</strong></div>
                <div>Solve Time: <strong style={{ color: 'var(--text-primary)' }}>{solveStats.timeTakenMs}ms</strong></div>
              </div>
            )}

            {/* Playback Controls widget */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              background: 'rgba(9, 9, 11, 0.4)', 
              padding: '10px 16px',
              borderRadius: '8px',
              marginBottom: '16px'
            }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  className="btn btn-sm" 
                  onClick={() => onPlaybackStep(-1)}
                  disabled={currentMoveIndex < 0}
                  title="Step Back"
                >
                  <SkipBack size={14} />
                </button>
                
                <button 
                  className="btn btn-sm btn-primary" 
                  onClick={() => setIsPlaybackPlaying(!isPlaybackPlaying)}
                  title={isPlaybackPlaying ? 'Pause Playback' : 'Play Solution'}
                >
                  {isPlaybackPlaying ? <Pause size={14} /> : <Play size={14} />}
                </button>
                
                <button 
                  className="btn btn-sm" 
                  onClick={() => onPlaybackStep(1)}
                  disabled={currentMoveIndex >= solution.length - 1}
                  title="Step Forward"
                >
                  <SkipForward size={14} />
                </button>
              </div>

              <div className="speed-slider-container">
                <span>Speed:</span>
                <input 
                  type="range" 
                  className="speed-slider"
                  min="200" 
                  max="1200" 
                  step="100"
                  value={1400 - playbackSpeed} // Inverse mapping so higher speed makes delay shorter
                  onChange={(e) => setPlaybackSpeed(1400 - parseInt(e.target.value))}
                />
              </div>
            </div>

            {/* Steps description */}
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <div style={{ marginBottom: '6px' }}>
                Step progress: <strong>{currentMoveIndex + 1}</strong> of <strong>{solution.length}</strong>
              </div>
              <div className="moves-list">
                {solution.map((move, idx) => (
                  <span 
                    key={`${move}-${idx}`}
                    className={`move-tag ${idx === currentMoveIndex ? 'active' : ''}`}
                  >
                    {move}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Speedcubing Timer Statistics panel */}
        <section className="glass-panel">
          <h2 className="section-title">
            <History size={16} /> Personal Stats & Session
          </h2>
          
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-val">{timerHistory.length}</div>
              <div className="stat-lbl">Solves</div>
            </div>
            <div className="stat-item">
              <div className="stat-val">{getBestTime()}</div>
              <div className="stat-lbl">Best Time</div>
            </div>
            <div className="stat-item">
              <div className="stat-val">{getAverage(5)}</div>
              <div className="stat-lbl">Avg of 5</div>
            </div>
            <div className="stat-item">
              <div className="stat-val">{getAverage(12)}</div>
              <div className="stat-lbl">Avg of 12</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Solve History Log</span>
            {timerHistory.length > 0 && (
              <button 
                className="btn btn-sm btn-danger" 
                style={{ padding: '2px 8px', fontSize: '0.75rem' }} 
                onClick={onClearHistory}
              >
                Clear
              </button>
            )}
          </div>

          {timerHistory.length === 0 ? (
            <div style={{ 
              fontSize: '0.8rem', 
              color: 'var(--text-secondary)', 
              textAlign: 'center', 
              padding: '20px',
              border: '1px dashed rgba(63, 63, 70, 0.3)',
              borderRadius: '8px'
            }}>
              No solves recorded yet. Use the speedcubing timer by holding Spacebar!
            </div>
          ) : (
            <div className="list-container">
              {timerHistory.slice().reverse().map((h, i) => (
                <div key={i} className="list-row">
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    #{timerHistory.length - i} - {new Date(h.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="time-val">{h.time.toFixed(2)}s</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Speedcubing Shortcut Hint Card */}
        <section className="glass-panel" style={{ background: 'rgba(139, 92, 246, 0.05)', border: '1px dashed rgba(139, 92, 246, 0.3)' }}>
          <h2 className="section-title" style={{ color: 'var(--accent-purple)', fontSize: '0.8rem' }}>
            <HelpCircle size={14} /> Quick Shortcuts
          </h2>
          <ul style={{ paddingLeft: '16px', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <li>Hold & Release <strong style={{ color: 'var(--text-primary)' }}>Spacebar</strong> to start/stop the WCA timer.</li>
            <li>Press keys <strong style={{ color: 'var(--text-primary)' }}>U, D, L, R, F, B</strong> to turn faces clockwise (hold <strong style={{ color: 'var(--text-primary)' }}>Shift</strong> for counter-clockwise).</li>
            <li>Click and drag the background to orbit and inspect the 3D cube.</li>
          </ul>
        </section>
      </div>
    </aside>
  );
}
