import React, { useState } from 'react';
import { CubeState, isValidState } from '../utils/cube-state';
import { X, Check, Camera } from 'lucide-react';

interface ColorPickerProps {
  initialState: CubeState;
  onApply: (state: CubeState) => void;
  onClose: () => void;
}

// Map color abbreviations to CSS classes and names
const COLOR_PALETTE = [
  { key: 'W', name: 'White', class: 'bg-color-w' },
  { key: 'Y', name: 'Yellow', class: 'bg-color-y' },
  { key: 'O', name: 'Orange', class: 'bg-color-o' },
  { key: 'R', name: 'Red', class: 'bg-color-r' },
  { key: 'G', name: 'Green', class: 'bg-color-g' },
  { key: 'B', name: 'Blue', class: 'bg-color-b' }
];

/**
 * Converts RGB values to HSL coordinates.
 * This is used to make color identification under different camera lighting
 * much more robust than standard Euclidean RGB distance.
 */
function rgbToHsl(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

/**
 * Classifies an RGB color into one of the 6 standard Rubik's Cube colors
 * using Hue, Saturation, and Lightness checks.
 */
function getClosestColor(r: number, g: number, b: number): string {
  const { h, s, l } = rgbToHsl(r, g, b);

  // 1. Detect White: high lightness and low saturation
  if (l > 75 && s < 25) return 'W';
  if (l > 55 && s < 15) return 'W'; // handles shadows on white stickers

  // 2. Detect colored facelets based on Hue ranges
  if (h >= 0 && h < 18) {
    // Red/Orange boundary: Orange has higher hue, Red has lower
    return s > 50 && l > 40 ? 'O' : 'R';
  }
  if (h >= 18 && h < 45) return 'O';   // Orange
  if (h >= 45 && h < 75) return 'Y';   // Yellow
  if (h >= 75 && h < 165) return 'G';  // Green
  if (h >= 165 && h < 255) return 'B'; // Blue

  // Wrap around for Red (Hue > 340)
  return 'R';
}

export default function ColorPicker({ initialState, onApply, onClose }: ColorPickerProps) {
  const [selectedColor, setSelectedColor] = useState<string>('W');
  const [state, setState] = useState<CubeState>({
    U: [...initialState.U],
    D: [...initialState.D],
    L: [...initialState.L],
    R: [...initialState.R],
    F: [...initialState.F],
    B: [...initialState.B]
  });

  const [validationError, setValidationError] = useState<string | null>(null);

  // Manually paint a single sticker
  const handleStickerClick = (face: keyof CubeState, index: number) => {
    if (index === 4) return; // Centers are locked

    setState(prev => ({
      ...prev,
      [face]: prev[face].map((color, i) => (i === index ? selectedColor : color))
    }));
    setValidationError(null);
  };

  /**
   * Reads an uploaded image file, renders it to an offscreen Canvas,
   * samples 9 points (the centers of a 3x3 grid), detects their colors,
   * and paints the selected face grid.
   */
  const handleImageUpload = (face: keyof CubeState, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Force a square render resolution for color sampling
        const sampleSize = 300;
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);

        const newColors = [...state[face]];
        const cellSize = sampleSize / 3;

        // Loop through 3x3 cell coordinates
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 3; col++) {
            const index = row * 3 + col;
            
            // Skip center tile (centers define face and are locked)
            if (index === 4) continue;

            // Target the center pixel of the grid cell
            const x = col * cellSize + cellSize / 2;
            const y = row * cellSize + cellSize / 2;

            const pixelData = ctx.getImageData(x, y, 1, 1).data;
            const r = pixelData[0];
            const g = pixelData[1];
            const b = pixelData[2];

            newColors[index] = getClosestColor(r, g, b);
          }
        }

        setState(prev => ({
          ...prev,
          [face]: newColors
        }));
        setValidationError(null);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    if (!isValidState(state)) {
      const counts: Record<string, number> = { W: 0, Y: 0, O: 0, R: 0, G: 0, B: 0 };
      const faces: (keyof CubeState)[] = ['U', 'D', 'L', 'R', 'F', 'B'];
      for (const f of faces) {
        for (const val of state[f]) {
          counts[val] = (counts[val] || 0) + 1;
        }
      }
      const countMsg = Object.entries(counts)
        .map(([color, num]) => `${color}: ${num}`)
        .join(', ');
      
      setValidationError(
        `Invalid cube state! Every color must have exactly 9 tiles. Current counts: [ ${countMsg} ].`
      );
      return;
    }

    onApply(state);
    onClose();
  };

  // Helper to render a 3x3 face grid along with a "Scan" button underneath
  const renderFaceGrid = (faceName: keyof CubeState, gridClass: string) => {
    const faceColors = state[faceName];
    return (
      <div 
        className={`face-wrapper ${gridClass}`} 
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}
      >
        <div className="face-grid" style={{ marginBottom: 0 }}>
          {faceColors.map((color, index) => {
            const isCenter = index === 4;
            const colorClass = COLOR_PALETTE.find(p => p.key === color)?.class || 'bg-color-w';
            
            return (
              <button
                key={`${faceName}-${index}`}
                onClick={() => handleStickerClick(faceName, index)}
                className={`sticker-btn ${colorClass} ${isCenter ? 'center-sticker' : ''}`}
                title={`${faceName} face sticker #${index + 1} (${isCenter ? 'Locked Center' : 'Paintable'})`}
                disabled={isCenter}
              />
            );
          })}
        </div>
        
        {/* Hidden File Input styled as a button label */}
        <label 
          className="btn btn-sm" 
          style={{ 
            padding: '2px 8px', 
            fontSize: '0.68rem', 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '4px', 
            width: '90px', 
            justifyContent: 'center',
            background: 'rgba(6, 182, 212, 0.1)',
            borderColor: 'rgba(6, 182, 212, 0.3)'
          }}
        >
          <Camera size={11} /> Scan Face
          <input 
            type="file" 
            accept="image/*" 
            style={{ display: 'none' }} 
            onChange={(e) => handleImageUpload(faceName, e)} 
          />
        </label>
      </div>
    );
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel">
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Custom Cube Paint & Scan</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Paint stickers manually or **Upload a Photo** of the face to scan colors automatically!
            </p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            <X size={24} />
          </button>
        </div>

        {/* Selected Color Palette Selector */}
        <div className="palette-container">
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginRight: '8px' }}>
            Active Paint Brush:
          </span>
          {COLOR_PALETTE.map(p => (
            <button
              key={p.key}
              onClick={() => setSelectedColor(p.key)}
              className={`palette-color ${p.class} ${selectedColor === p.key ? 'selected' : ''}`}
              title={`Brush: ${p.name}`}
            />
          ))}
        </div>

        {/* 2D Unfolded Net Viewport */}
        <div className="cube-net-container">
          {renderFaceGrid('U', 'grid-u')}
          {renderFaceGrid('L', 'grid-l')}
          {renderFaceGrid('F', 'grid-f')}
          {renderFaceGrid('R', 'grid-r')}
          {renderFaceGrid('B', 'grid-b')}
          {renderFaceGrid('D', 'grid-d')}
        </div>

        {validationError && (
          <div style={{ 
            color: '#f87171', 
            background: 'rgba(239, 68, 68, 0.1)', 
            border: '1px solid rgba(239, 68, 68, 0.2)', 
            padding: '12px', 
            borderRadius: '8px', 
            marginBottom: '20px',
            fontSize: '0.85rem',
            lineHeight: 1.4
          }}>
            {validationError}
          </div>
        )}

        <div className="flex-between">
          <span className="info-text">
            * Centers are locked (White Up, Yellow Down, Orange Left, Red Right, Green Front, Blue Back).
          </span>
          <div className="flex-gap-12">
            <button className="btn" onClick={onClose}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSubmit}>
              <Check size={18} /> Apply to 3D Cube
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
